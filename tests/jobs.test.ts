import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { enqueue, poll, worker } from '@/server/jobs'
import { generate, ModelError } from '@/server/model'

vi.mock('@/server/model', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/server/model')>()),
  generate: vi.fn(),
}))

const input = { requestId: 'request-1', prompt: '私有需求文本', base: null }
const sample = {
  artifact: {
    title: '计数器',
    summary: '点击加一',
    html: '<button>+</button>',
    css: '',
    js: '',
    fields: [],
  },
  usage: { inputTokens: 123, outputTokens: 81 },
}
const origin = 'https://app.invalid'
const strong = 'https://strong.invalid'
const endpoint = origin + '/.netlify/functions/mori-background'

// Run the real Netlify client against an in-memory store with atomic HTTP preconditions.
function localBackend(ack = 202) {
  const records = new Map<string, { etag: string; body: string }>()
  let version = 0
  let dispatch: Request
  vi.mocked(fetch).mockImplementation(async (url, init) => {
    if (String(url) === endpoint) {
      dispatch = new Request(url, init)
      return new Response(null, { status: ack })
    }
    const address = new URL(String(url))
    if (address.origin !== strong) throw new Error('Unexpected destination')
    const key = address.pathname
    const entry = records.get(key)
    const method = init?.method?.toUpperCase()
    if (method === 'DELETE') {
      records.delete(key)
      return new Response(null, { status: 204 })
    }
    if (method === 'GET' || method === 'HEAD') {
      return entry
        ? new Response(method === 'GET' ? entry.body : null, { headers: { etag: entry.etag } })
        : new Response(null, { status: 404 })
    }
    if (method !== 'PUT') throw new Error('Unexpected method')
    const headers = new Headers(init?.headers)
    const valid = entry ? headers.get('if-match') === entry.etag : headers.get('if-none-match') === '*'
    if (!valid) return new Response(null, { status: 412 })
    const etag = '"' + ++version + '"'
    records.set(key, { etag, body: String(init?.body) })
    return new Response(null, { headers: { etag } })
  })
  return { records, delivery: () => dispatch.clone() }
}

async function queue() {
  const response = await enqueue(input, 'test-model', origin)
  expect(response.status).toBe(202)
  const { job, requestId } = await response.json()
  expect(requestId).toBe(input.requestId)
  expect(job).toMatch(/^[0-9a-f-]{36}$/)
  return job as string
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubEnv('RATE_LIMIT_SALT', 'local-sample-salt')
  vi.stubGlobal('fetch', vi.fn())
  vi.stubGlobal(
    'netlifyBlobsContext',
    btoa(
      JSON.stringify({
        siteID: 'local-site',
        token: 'test-only',
        edgeURL: 'https://eventual.invalid',
        uncachedEdgeURL: strong,
      }),
    ),
  )
  vi.mocked(generate).mockReset().mockResolvedValue(sample)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

it('claims concurrent deliveries once, publishes full drafts and removes the consumed result', async () => {
  const { delivery, records } = localBackend()
  const ticket = await queue()
  expect(await (await poll(ticket, false)).json()).toEqual({ requestId: input.requestId, type: 'start' })
  let write!: (delta: string) => void
  let finish!: () => void
  vi.mocked(generate).mockImplementation(async (data, model, _signal, onDelta) => {
    expect(data).toEqual(input)
    expect(model).toBe('test-model')
    write = onDelta!
    await new Promise<void>((resolve) => {
      finish = resolve
    })
    return sample
  })
  const calls = Promise.all([worker(delivery()), worker(delivery())])
  await vi.advanceTimersByTimeAsync(1)
  expect(generate).toHaveBeenCalledTimes(1)
  write('第一段')
  await vi.advanceTimersByTimeAsync(3000)
  expect(await (await poll(ticket, false)).json()).toEqual({
    type: 'delta',
    requestId: input.requestId,
    text: '第一段',
  })
  write('第二段')
  await vi.advanceTimersByTimeAsync(3000)
  expect(await (await poll(ticket, false)).json()).toMatchObject({ type: 'delta', text: '第一段第二段' })
  finish()
  await vi.advanceTimersByTimeAsync(1)
  for (const [url, opts] of vi.mocked(fetch).mock.calls) {
    if (String(url) === endpoint) continue
    const stored = String(url) + String(opts?.body)
    expect(stored).not.toContain(ticket)
    expect(stored).not.toContain(input.prompt)
    expect(stored).not.toContain('local-sample-salt')
  }
  expect(await (await poll(ticket, false)).json()).toEqual({
    type: 'done',
    requestId: input.requestId,
    ...sample,
  })
  expect(records.size).toBe(0)
  expect((await poll(ticket, false)).status).toBe(404)
  await worker(delivery())
  expect(generate).toHaveBeenCalledTimes(1)
  await vi.advanceTimersByTimeAsync(5000)
  await calls
})

it('validates the signature and expiry before accessing the model', async () => {
  const { delivery } = localBackend()
  await queue()
  const message = delivery()
  const raw = await message.text()
  for (const request of [
    new Request(endpoint, { method: 'POST', body: raw }),
    new Request(endpoint, {
      method: 'POST',
      body: raw.replace('test-model', 'other'),
      headers: message.headers,
    }),
  ])
    expect((await worker(request)).status).toBe(403)
  await vi.advanceTimersByTimeAsync(61_000)
  expect((await worker(delivery())).status).toBe(403)
  expect(generate).not.toHaveBeenCalled()
})

it('cancels before dispatch without allowing replay or writes for unknown tickets', async () => {
  const { delivery, records } = localBackend()
  const job = await queue()
  expect(await (await poll(job, true)).json()).toMatchObject({ code: 'cancelled' })
  await worker(delivery())
  expect(generate).not.toHaveBeenCalled()
  expect((await poll('invalid', true)).status).toBe(404)
  expect((await poll(job, true)).status).toBe(404)
  expect(records.size).toBe(0)
})

it('aborts generation after cancellation even when no tokens arrive', async () => {
  const { delivery, records } = localBackend()
  const job = await queue()
  let signal!: AbortSignal
  vi.mocked(generate).mockImplementation((_input, _model, upstream) => {
    signal = upstream
    return new Promise((_resolve, reject) =>
      signal.addEventListener('abort', () => reject(new Error('stopped'))),
    )
  })
  const task = worker(delivery())
  await vi.advanceTimersByTimeAsync(1)
  expect(signal.aborted).toBe(false)
  await poll(job, true)
  await vi.advanceTimersByTimeAsync(3000)
  await task
  expect(signal.aborted).toBe(true)
  expect(records.size).toBe(0)
})

it('hides upstream details, preserves safe errors and deletes unclaimed results', async () => {
  const { delivery, records } = localBackend()
  vi.mocked(generate)
    .mockRejectedValueOnce(new Error('private detail'))
    .mockRejectedValueOnce(new ModelError('timeout', '生成超时'))
  for (const message of ['生成失败，请稍后重试。', '生成超时']) {
    const ticket = await queue()
    const task = worker(delivery())
    await vi.advanceTimersByTimeAsync(1)
    expect(await (await poll(ticket, false)).json()).toMatchObject({
      type: 'error',
      requestId: input.requestId,
      message,
    })
    await vi.advanceTimersByTimeAsync(5000)
    await task
  }
  await queue()
  const abandoned = worker(delivery())
  await vi.advanceTimersByTimeAsync(61_000)
  await abandoned
  expect(records.size).toBe(0)
})

it('removes rejected dispatches and fails closed without a signing secret', async () => {
  const { records } = localBackend(500)
  expect((await enqueue(input, 'test-model', origin)).status).toBe(503)
  expect(records.size).toBe(0)
  vi.stubEnv('RATE_LIMIT_SALT', '')
  vi.mocked(fetch).mockClear()
  expect((await enqueue(input, 'test-model', origin)).status).toBe(503)
  expect(fetch).not.toHaveBeenCalled()
})
