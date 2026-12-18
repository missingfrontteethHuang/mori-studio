import { execFileSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createContext, runInContext } from 'node:vm'
import { strFromU8, unzipSync } from 'fflate'
import { describe, expect, it } from 'vitest'
import { buildAppArchive } from '@/browser/export-app'
import { generateLocal } from '@/core/local'
import type { Artifact } from '@/core/contracts'

const app = generateLocal('记账本，显示总支出', null)

function unpack(artifact: Artifact) {
  return Object.fromEntries(
    Object.entries(unzipSync(buildAppArchive(artifact))).map(([path, bytes]) => [
      path,
      strFromU8(bytes),
    ]),
  )
}

function payload(script: string) {
  expect(script).toMatch(/^const snapshot = "[a-zA-Z0-9+/]+=*"\n$/)
  return JSON.parse(Buffer.from(script.split('"')[1], 'base64').toString('utf8'))
}

describe('应用源码 ZIP', () => {
  it('仅打包选中的源文件、配置和离线运行时，每次导出有独立的数据空间', () => {
    const extra = {
      ...app,
      summary: 'private-summary',
      records: [{ name: 'private-record' }],
      prompt: 'private-chat',
      apiKey: 'private-secret',
    }
    const files = unpack(extra)
    expect(Object.keys(files).sort()).toEqual([
      'README.md',
      'index.html',
      'refresh.mjs',
      'runtime.js',
      'snapshot.js',
      'src/app.css',
      'src/app.html',
      'src/app.js',
      'src/app.json',
    ])
    const config = JSON.parse(files['src/app.json'])
    expect(config).toEqual({ storageId: expect.any(String), title: app.title, fields: app.fields })
    expect(JSON.parse(unpack(extra)['src/app.json']).storageId).not.toBe(config.storageId)
    expect(files['src/app.html']).toBe(app.html)
    expect(files['src/app.css']).toBe(app.css)
    expect(files['src/app.js']).toBe(app.js)
    expect(Object.values(files).join('')).not.toContain('private-')
    expect(payload(files['snapshot.js'])).toEqual({
      ...config,
      html: app.html,
      css: app.css,
      js: app.js,
    })
  })

  it('终止标记和 Unicode 字符完整往返，宿主代码始终固定', () => {
    const marker = '</script></style></template></title>中文🪴\u2028\u2029'
    const files = unpack({ ...app, title: marker, html: marker, js: marker, css: marker })
    const baseline = unpack(app)
    for (const path of ['index.html', 'runtime.js', 'refresh.mjs', 'README.md']) {
      expect(files[path]).toBe(baseline[path])
    }
    expect(payload(files['snapshot.js'])).toMatchObject({
      title: marker,
      html: marker,
      js: marker,
      css: marker,
    })
    expect(files['runtime.js']).toContain("frame.sandbox.add('allow-scripts')")
    expect(files['runtime.js']).not.toContain('allow-same-origin')
  })

  it('启动宿主，通过私有端口保存、更新、读取和删除记录，无效变更不覆盖存储', () => {
    const files = unpack(app)
    const local = new Map<string, string>()

    // Execute the fixed host only. The mock frame receives the source files but never executes them.
    function start(noStorage = false) {
      const messages: { type?: string; records?: { id: string }[]; error?: string }[] = []
      const notice = { textContent: '' }
      const frame = {
        srcdoc: '',
        sandbox: { add() {} },
        contentWindow: { postMessage() {} },
        onload() {},
      }
      const port = { postMessage: (data: object) => messages.push(data) }
      const context = createContext({
        crypto,
        atob,
        btoa,
        TextDecoder,
        TextEncoder,
        DOMException,
        port,
        location: { pathname: '/index.html' },
        document: {
          getElementById: () => notice,
          createElement: () => frame,
          body: { append: () => frame.onload() },
        },
        localStorage: {
          getItem(key: string) {
            if (noStorage) throw new DOMException('blocked', 'SecurityError')
            return local.get(key) ?? null
          },
          setItem: (key: string, data: string) => local.set(key, data),
        },
        MessageChannel: class {
          port1 = port
        },
        clearTimeout() {},
        setTimeout() {},
      })
      runInContext(files['snapshot.js'], context)
      runInContext(files['runtime.js'], context)
      expect(frame.srcdoc).not.toContain('NONCE_PLACEHOLDER')
      expect(frame.srcdoc).toContain('default-src')
      expect(messages[0]).toMatchObject({ type: 'init', html: app.html, js: app.js, css: app.css })
      runInContext('port.onmessage({data:{type:"ready"}})', context)
      return {
        initial: messages[0].records!,
        notice,
        write(change: object) {
          context.change = JSON.stringify(change)
          runInContext(
            'port.onmessage({data:{type:"write", request:1, change:JSON.parse(change)}})',
            context,
          )
          return messages.at(-1)!
        },
      }
    }
    const first = start()
    expect(first.initial).toEqual([])
    const values = { name: '咖啡', amountCents: 1800, category: '餐饮', note: '' }
    const added = first.write({ op: 'add', values })
    const id = added.records![0].id
    expect(first.write({ op: 'update', id, values: { amountCents: 0.3 } }).error).toBeTruthy()
    const second = start()
    expect(second.initial).toEqual([{ ...values, id }])
    expect(second.write({ op: 'update', id, values: { name: '午餐' } }).records).toEqual([
      { ...values, name: '午餐', id },
    ])
    expect(first.write({ op: 'remove', id }).error).toBeTruthy()
    expect(second.write({ op: 'remove', id }).records).toEqual([])
    const temporary = start(true)
    expect(temporary.write({ op: 'add', values }).records).toHaveLength(1)
    expect(temporary.notice.textContent).toContain('临时保留')
    expect(start().initial).toEqual([])
  })

  it('更新工具只读取文本，修改源码后重建离线快照', () => {
    const files = unpack(app)
    const directory = mkdtempSync(join(tmpdir(), 'mori-export-'))
    try {
      mkdirSync(join(directory, 'src'))
      for (const [path, text] of Object.entries(files)) writeFileSync(join(directory, path), text)
      const updated = 'throw new Error("源码只能以文本读取") // </script>'
      writeFileSync(join(directory, 'src/app.js'), updated)
      execFileSync(process.execPath, [join(directory, 'refresh.mjs')])
      const next = readFileSync(join(directory, 'snapshot.js'), 'utf8')
      expect(payload(next)).toEqual({ ...payload(files['snapshot.js']), js: updated })
    } finally {
      rmSync(directory, { recursive: true, force: true })
    }
  })
})
