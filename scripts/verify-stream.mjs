// Local integration fixture. Build first, then run node scripts/verify-stream.mjs.
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { setTimeout as delay } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'

const host = '127.0.0.1'
const webPort = 3221
const mockPort = 3222
const model = 'mock-stream-test'
const root = new URL('../', import.meta.url)

function counter({ prompt, repair }) {
  const fails = prompt.includes('连续失败') || (prompt.includes('修复一次') && !repair)
  const reset = prompt.includes('修复一次') && repair
  return {
    title: '计数器',
    summary: reset ? '修复了启动错误，新增清零按钮。' : '点击加一，计数自动保存在此浏览器。',
    fields: [{ key: 'count', type: 'number', unit: '次' }],
    html: '<div id="root" data-mori-react="1"></div>',
    css: `body { font: 16px system-ui; text-align: center; color: #2a2754; background: #f6f5ff }
main { margin: 12vh auto 0; padding: 24px }
small { color: #6e678e }
h1 { font-size: 24px; margin-bottom: 0 }
output { display: block; font: bold 80px/1.5 system-ui; font-variant-numeric: tabular-nums }
button { margin: 4px; border: 0; border-radius: 12px; padding: 12px 26px; background: #6043c9; color: white; font: inherit; cursor: pointer }
#reset { background: #e8e3fc; color: #36257e }`,
    js: fails
      ? 'export default function App(){ throw new Error("模拟启动失败") }'
      : `import { useState } from 'react'
import { api } from './storage'
export default function App() {
  const [rows, setRows] = useState(api.records)
  const count = rows[0]?.count ?? 0
  async function save(count: number) {
    setRows(await (rows[0] ? api.update(rows[0].id,{count}) : api.add({count})))
  }
  return <main>
    <small>本地模拟 · 流式验收</small>
    <h1>计数器</h1>
    <output id="count" aria-live="polite">{count}</output>
    <form id="counter" onSubmit={e=>{e.preventDefault();void save(count+1)}}>
      <button id="plus" type="submit">加一</button>
      ${reset ? '<button id="reset" type="button" onClick={()=>save(0)}>清零</button>' : ''}
    </form>
  </main>
}`,
  }
}

// Reproduce the SDK's Responses API lifecycle, including genuine pauses before completion.
async function streamCounter(response, input) {
  const text = JSON.stringify(counter(input))
  const item = { type: 'message', id: 'msg_1', role: 'assistant', status: 'in_progress', content: [] }
  const part = { type: 'output_text', text: '', annotations: [] }
  const ids = { item_id: item.id, output_index: 0, content_index: 0 }
  const state = { id: 'resp_1', status: 'in_progress', output: [] }
  let sequence = 0
  const emit = (type, data) => {
    const event = JSON.stringify({ type, sequence_number: sequence++, ...data })
    response.write(`event: ${type}\ndata: ${event}\n\n`)
  }
  response.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' })
  response.on('close', () => {
    if (!response.writableEnded) console.log('已停止模拟输出。')
  })
  emit('response.created', { response: state })
  emit('response.output_item.added', { output_index: 0, item })
  emit('response.content_part.added', { ...ids, part })
  const size = Math.ceil(text.length / 30)
  for (let offset = 0; offset < text.length; offset += size) {
    await delay(110)
    if (response.destroyed) return
    emit('response.output_text.delta', { ...ids, delta: text.slice(offset, offset + size) })
  }
  const done = { ...item, status: 'completed', content: [{ ...part, text }] }
  emit('response.output_text.done', { ...ids, text })
  emit('response.content_part.done', { ...ids, part: { ...part, text } })
  emit('response.output_item.done', { output_index: 0, item: done })
  // Explicit fixtures for checking the per-request display and repair totals.
  const usage = input.repair
    ? { input_tokens: 480, output_tokens: 220, total_tokens: 700 }
    : { input_tokens: 320, output_tokens: 180, total_tokens: 500 }
  emit('response.completed', { response: { ...state, status: 'completed', output: [done], usage } })
  response.end()
}

const mock = createServer(async (request, response) => {
  if (request.method !== 'POST' || request.url !== '/v1/responses') return response.writeHead(404).end()
  try {
    let raw = ''
    request.setEncoding('utf8')
    for await (const chunk of request) {
      raw += chunk
      if (raw.length > 256 * 1024) return response.writeHead(413).end()
    }
    const body = JSON.parse(raw)
    if (!body.stream || body.model !== model) return response.writeHead(400).end()
    const input = JSON.parse(body.input)
    console.log(input.repair ? '收到修复请求。' : '收到生成请求。')
    await streamCounter(response, input)
  } catch {
    if (!response.headersSent) response.writeHead(400)
    response.end()
  }
})

if (!existsSync(new URL('.next/BUILD_ID', root))) {
  console.error('缺少生产构建，请先执行 npm run build。')
  process.exit(1)
}

const next = createRequire(import.meta.url).resolve('next/dist/bin/next')
mock.once('error', () => {
  console.error(`模拟服务未能启动，请检查本机端口 ${mockPort}。`)
  process.exitCode = 1
})
mock.listen(mockPort, host, () => {
  // Only pass the synthetic credentials, a loopback upstream and local quota configuration.
  const web = spawn(process.execPath, [next, 'start', '--hostname', host, '--port', String(webPort)], {
    cwd: fileURLToPath(root),
    stdio: 'inherit',
    env: {
      PATH: process.env.PATH,
      HOME: process.env.HOME,
      NODE_ENV: 'production',
      NEXT_TELEMETRY_DISABLED: '1',
      OPENAI_BASE_URL: `http://${host}:${mockPort}/v1`,
      OPENAI_API_KEY: 'local-only-placeholder',
      OPENAI_MODEL: model,
      VERCEL: '',
      UPSTASH_REDIS_REST_URL: '',
      UPSTASH_REDIS_REST_TOKEN: '',
      RATE_LIMIT_SALT: '',
    },
  })
  console.log(`本地验收 http://${host}:${webPort} · 模拟模型 ${model} · Ctrl+C 退出`)
  console.log('Token 用量为固定模拟数据。普通请求输入 320、输出 180，修复请求输入 480、输出 220。')
  console.log(
    '选择模拟模型，依次发送「计数器」「修复一次」「连续失败」，最后发送任意内容并在 3 秒内停止。',
  )
  console.log('每次生成或修复占一次本地配额，完整一轮共 6 次。重启脚本可重新验收。')
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
    process.once(signal, () => web.kill('SIGTERM'))
  }
  web.once('error', () => {
    console.error('Next.js 启动失败。')
    process.exitCode = 1
  })
  web.once('close', (code) => {
    mock.close()
    mock.closeAllConnections()
    if (code) process.exitCode = code
  })
})
