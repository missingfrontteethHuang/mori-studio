import { createContext, runInContext } from 'node:vm'
import { strFromU8, unzipSync } from 'fflate'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'
import { buildAppArchive } from '@/browser/export-app'
import { reactProject } from '@/core/react-project'
import { tripExample } from '@/core/trip-example'
import type { Artifact } from '@/core/contracts'

const app: Artifact = {
  title: '中文 & <标题> 🎒',
  summary: 'private-summary',
  fields: [
    { key: 'item', type: 'string', unit: '' },
    { key: 'amount', type: 'number', unit: '分' },
    { key: 'paid', type: 'boolean', unit: '' },
  ],
  html: '<div id="root" data-mori-react="1"></div>',
  js: `import { useState } from 'react'
import { api, type Row } from './storage'

function Title({ count }: { count: number }) {
  return <h1>{"旅行清单 & 账单"} <sup>{count} 笔</sup></h1>
}

export default function App() {
  const [rows, setRows] = useState<Row[]>(api.records)
  return <main>
    <Title count={rows.length} />
    <button onClick={async () => setRows(await api.add({ item: '午餐', amount: 2560, paid: false }))}>
      记一笔
    </button>
  </main>
}
`,
  css: 'body > div:nth-of-type(1) > main > h1 { color: #007c5b }',
}

function unpack(artifact: Artifact) {
  return Object.fromEntries(
    Object.entries(unzipSync(buildAppArchive(artifact))).map(([file, bytes]) => [
      file,
      strFromU8(bytes),
    ]),
  )
}

describe('React 工程导出', () => {
  it('分账样例明确标注为模板，每次独立创建项目，导出不带示例成员和账单', () => {
    const project = tripExample()
    const [first] = project.versions
    expect(first.engine).toBe('React 模板')
    expect(project.active).toBe(first.id)
    expect(tripExample().id).not.toBe(project.id)
    const members = project.records.filter((row) => row.kind === 'member')
    const bills = project.records.filter((row) => row.kind === 'expense')
    expect(members).toHaveLength(4)
    expect(bills).toHaveLength(7)
    expect(bills.every((b) => members.some((m) => m.id === b.payer))).toBe(true)
    expect(bills.reduce((sum, b) => sum + Number(b.amount), 0)).toBe(368000)
    const files = unpack(first.artifact)
    expect(files['src/App.tsx']).toContain('<h2>大理漫游记</h2>')
    expect(Object.values(files).join('')).not.toMatch(/古城民宿|小林/)
  })

  it('还原 CLI 文件、保留 TSX 和样式，分离工作台数据和不同导出的存储', () => {
    const input = {
      ...app,
      records: [{ item: 'private-row' }],
      apiKey: 'private-secret',
      prompt: 'private-prompt',
    }
    const preview = reactProject(input)
    const files = unpack(input)
    expect(preview).toEqual(reactProject(input))
    expect(Object.keys(files).sort()).toEqual(Object.keys(preview).sort())
    for (const name of Object.keys(files)) {
      if (name !== 'src/storage.ts') expect(files[name]).toBe(preview[name])
    }
    expect(files['src/storage.ts']).not.toEqual(unpack(input)['src/storage.ts'])
    expect(files['src/App.tsx']).toBe(app.js)
    expect(files['src/App.css']).toBe(app.css)
    expect(files['src/main.tsx']).toContain("import App from './App.tsx'")
    expect(files['src/main.tsx']).toContain("import './App.css'")
    expect(files['index.html']).toContain(app.html)
    expect(files['index.html']).toContain('中文 &amp; &lt;标题&gt; 🎒')
    expect(files['vite.config.ts']).toContain('@vitejs/plugin-react')
    expect(JSON.parse(files['package.json'])).toMatchObject({
      scripts: { dev: 'vite', build: 'vite build', typecheck: 'tsc -b' },
      dependencies: { react: expect.any(String), 'react-dom': expect.any(String) },
    })
    expect(Object.values(files).join('')).not.toContain('private-')
  })

  it('隔离标题中的 HTML 结束标签和 Vite 环境变量占位符', () => {
    const files = unpack({ ...app, title: '</title><img src="x">%VITE_TEST%' })
    expect(files['index.html']).not.toContain('</title><img')
    expect(files['index.html']).not.toContain('%VITE_TEST%')
  })

  it('独立存储拒绝非法字段、金额和过期写入，刷新后可以更新和移除', async () => {
    // Only the fixed project template runs here, never generated app code.
    const source = ts.transpileModule(reactProject(app)['src/storage.ts'], {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText
    const saved = new Map<string, string>()
    function open() {
      const context = createContext({
        exports: {},
        crypto,
        TextEncoder,
        structuredClone,
        location: { pathname: '/' },
        localStorage: {
          getItem(key: string) {
            return saved.get(key) ?? null
          },
          setItem(key: string, json: string) {
            saved.set(key, json)
          },
        },
      })
      runInContext(source, context)
      return (expression: string) => runInContext('exports.api.' + expression, context)
    }
    const first = open()
    const added = await first("add({item:'午餐',amount:2560,paid:false})")
    expect(added).toHaveLength(1)
    added[0].item = '副本'
    const id = JSON.stringify(added[0].id)
    await expect(first(`update(${id}, {amount:1.5})`)).rejects.toThrow()
    await expect(first(`update(${id}, {amount:NaN})`)).rejects.toThrow()
    await expect(first(`update(${id}, {paid:'yes'})`)).rejects.toThrow()
    await expect(first(`update(${id}, {id:'bad'})`)).rejects.toThrow()
    await expect(first(`update(${id}, {item:'a'.repeat(262144)})`)).rejects.toThrow()
    const second = open()
    expect(second('records')).toEqual([{ id: added[0].id, item: '午餐', amount: 2560, paid: false }])
    expect(await second(`update(${id}, {paid:true})`)).toMatchObject([{ paid: true }])
    await expect(first(`remove(${id})`)).rejects.toThrow()
    expect(await second(`remove(${id})`)).toEqual([])
    expect(open()('records')).toEqual([])
  })
})
