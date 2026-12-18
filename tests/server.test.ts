import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GET, POST } from '@/app/api/generate/route'
import { reserve } from '@/server/quota'

const local = 'http://127.0.0.1:3000'
const sample = {
  title: '清单',
  summary: '记录行程',
  fields: [],
  html: '<main>行程</main>',
  css: '',
  js: '',
}
const input = { requestId: 'run-1', prompt: '增加摘要', base: sample }

function request(body: unknown = input, origin = local, url = local) {
  return new Request(url + '/api/generate', {
    method: 'POST',
    headers: { origin, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
}

function mockModel(content: object, status = 'completed', usage?: object) {
  return Response.json({
    status,
    usage,
    output: [{ type: 'message', role: 'assistant', status, content: [content] }],
  })
}

let day = 0
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(Date.UTC(2026, 0, ++day))
  vi.stubGlobal('fetch', vi.fn())
  vi.stubEnv('OPENAI_API_KEY', 'test-key')
  vi.stubEnv('OPENAI_BASE_URL', 'https://model.invalid/v1')
  vi.stubEnv('OPENAI_MODEL', 'test-model')
  vi.stubEnv('VERCEL', '')
  vi.stubEnv('MORI_NETLIFY', '')
  vi.stubEnv('MORI_PUBLIC_ORIGIN', undefined)
  vi.stubEnv('UPSTASH_REDIS_REST_URL', '')
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.useRealTimers()
})

describe('generation API', () => {
  it('disables generation without credentials and never substitutes a sample', async () => {
    vi.stubEnv('OPENAI_API_KEY', '')
    expect(await GET(request()).json()).toMatchObject({ enabled: false, model: null })
    const res = await POST(request())
    expect(res.status).toBe(503)
    expect(await res.json()).toMatchObject({ ok: false, code: 'not_configured' })
    expect(fetch).not.toHaveBeenCalled()
  })

  it('requires shared quota storage on public hosts', async () => {
    const site = 'https://app.example'
    expect((await POST(request(input, site, site))).status).toBe(503)
    expect(fetch).not.toHaveBeenCalled()
  })

  it('stops at Redis on a quota denial or an outage, without sending raw IPs', async () => {
    const site = 'https://app.example'
    vi.stubEnv('UPSTASH_REDIS_REST_URL', 'https://redis.invalid')
    vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', 'test-token')
    vi.stubEnv('RATE_LIMIT_SALT', 'test-salt')
    vi.stubEnv('VERCEL', '1')
    vi.mocked(fetch)
      .mockResolvedValueOnce(Response.json([{ result: 140 }]))
      .mockRejectedValueOnce(new Error('Redis unavailable'))
    const req = request(input, site, site)
    req.headers.set('x-vercel-forwarded-for', '192.0.2.55')
    req.headers.set('x-mori-client-ip', '192.0.2.88')
    const denied = await POST(req)
    expect(denied.status).toBe(429)
    expect(denied.headers.get('retry-after')).toBe('140')
    const second = request(input, site, site)
    second.headers.set('x-vercel-forwarded-for', '192.0.2.55')
    expect((await POST(second)).status).toBe(503)
    expect(fetch).toHaveBeenCalledTimes(2)
    const commands = vi.mocked(fetch).mock.calls.map(([url, init]) => {
      expect(String(url)).toContain('https://redis.invalid/')
      expect(String(init?.body)).not.toContain('192.0.2.55')
      expect(String(init?.body)).not.toContain('192.0.2.88')
      const [command] = JSON.parse(String(init?.body))
      expect(command.slice(5, 7)).toEqual([30, 6])
      return command
    })
    expect(commands[0]).toEqual(commands[1])
  })

  it('rejects foreign origins, unknown data and oversized requests before generation', async () => {
    expect((await POST(request(input, 'https://other.example'))).status).toBe(403)
    expect((await POST(request({ ...input, records: [] }))).status).toBe(400)
    expect((await POST(request({ ...input, prompt: 'a'.repeat(801) }))).status).toBe(400)
    expect((await POST(request({ ...input, prompt: '中'.repeat(33000) }))).status).toBe(413)
    expect(fetch).not.toHaveBeenCalled()
  })

  it('sends a strict schema, current source and prompt, and parses the real SDK response', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      mockModel({ type: 'output_text', text: JSON.stringify(sample) }),
    )
    const res = await POST(request())
    expect(await res.json()).toEqual({ ok: true, requestId: input.requestId, artifact: sample })
    const [url, init] = vi.mocked(fetch).mock.calls[0]
    expect(String(url)).toBe('https://model.invalid/v1/responses')
    const body = JSON.parse(String(init?.body))
    expect(body).toMatchObject({
      store: false,
      model: 'test-model',
      max_output_tokens: 6000,
      text: { format: { strict: true, type: 'json_schema' } },
    })
    expect(JSON.parse(body.input)).toEqual({ base: sample, prompt: input.prompt })
    expect(res.headers.get('cache-control')).toBe('no-store')
  })

  it('requests TSX without an HTML literal and injects only the trusted entrypoint', async () => {
    vi.stubEnv('OPENAI_MODEL', undefined)
    const react = {
      title: '计数',
      summary: '测试',
      fields: [],
      css: 'main{color:red}',
      js: 'export default function App(){return <main>测试</main>}',
    }
    vi.mocked(fetch).mockResolvedValueOnce(
      mockModel({ type: 'output_text', text: JSON.stringify(react) }),
    )
    const result = await (await POST(request({ ...input, base: null }))).json()
    expect(result.artifact.html).toBe('<div id="root" data-mori-react="1"></div>')
    expect(result.artifact.js).toContain('export default function App()')
    const body = JSON.parse(String(vi.mocked(fetch).mock.calls[0][1]?.body))
    expect(body.model).toBe('gpt-6.3-astra')
    expect(body.text.format.schema.properties).not.toHaveProperty('html')
    expect(body.instructions).toContain('App.tsx')
  })

  it('forwards only provider-reported token counts, including zero', async () => {
    const content = { type: 'output_text', text: JSON.stringify(sample) }
    vi.mocked(fetch)
      .mockResolvedValueOnce(
        mockModel(content, 'completed', { input_tokens: 800, output_tokens: 0, total_tokens: 800 }),
      )
      .mockResolvedValueOnce(mockModel(content, 'completed', { input_tokens: 800, total_tokens: 900 }))
      .mockResolvedValueOnce(
        mockModel({ type: 'refusal', refusal: 'declined' }, 'completed', {
          input_tokens: 390,
          output_tokens: 5,
        }),
      )
    expect((await (await POST(request())).json()).usage).toEqual({ inputTokens: 800, outputTokens: 0 })
    expect(await (await POST(request())).json()).not.toHaveProperty('usage')
    expect(await (await POST(request())).json()).toMatchObject({
      ok: false,
      code: 'refused',
      usage: { inputTokens: 390, outputTokens: 5 },
    })
  })

  it.each([
    ['refused', { type: 'refusal', refusal: 'declined' }, 'completed'],
    ['incomplete', { type: 'output_text', text: '{' }, 'incomplete'],
    ['invalid_output', { type: 'output_text', text: '{}' }, 'completed'],
    [
      'unsupported',
      { type: 'output_text', text: JSON.stringify({ ...sample, html: '<script>1</script>' }) },
      'completed',
    ],
  ] as const)('handles %s without persisting a broken artifact', async (code, content, status) => {
    vi.mocked(fetch).mockResolvedValueOnce(mockModel(content, status))
    const res = await POST(request())
    expect(res.status).toBe(422)
    expect(await res.json()).toMatchObject({ ok: false, requestId: input.requestId, code })
  })

  it('prevents SDK retries and suppresses raw provider errors', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      Response.json({ error: { message: 'provider detail' } }, { status: 500 }),
    )
    const res = await POST(request())
    expect(res.status).toBe(502)
    expect(await res.text()).not.toContain('provider detail')
    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it('enforces both fixed windows and returns retry times', async () => {
    for (let i = 0; i < 10; i++) {
      for (let j = 0; j < 6; j++) expect(await reserve(request())).toBe(0)
      if (i === 0) {
        const res = await POST(request())
        expect(res.status).toBe(429)
        expect(res.headers.get('retry-after')).toBe('600')
      }
      vi.setSystemTime(Date.now() + 600_000)
    }
    expect(await reserve(request())).toBe(86400 - 6000)
    expect(fetch).not.toHaveBeenCalled()
  })
})

// Real SDK parser, fake upstream bytes. Pause part way through a response so a test
// can prove the first delta reaches the caller before the completion is available.
function openModelStream(commentary?: string) {
  let writer!: ReadableStreamDefaultController<Uint8Array>
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      writer = controller
    },
  })
  vi.mocked(fetch).mockResolvedValueOnce(
    new Response(body, { headers: { 'Content-Type': 'text/event-stream' } }),
  )
  let sequence = 0
  const push = (type: string, data: object) => {
    const json = JSON.stringify({ type, sequence_number: sequence++, ...data })
    writer.enqueue(new TextEncoder().encode(`event: ${type}\ndata: ${json}\n\n`))
  }
  const part = { type: 'output_text', text: '', annotations: [] }
  const response = { id: 'resp_1', status: 'in_progress', output: [] as object[] }
  push('response.created', { response })
  function message(phase?: 'commentary' | 'final_answer') {
    const index = response.output.length
    const item = {
      type: 'message',
      id: `msg_${index}`,
      phase,
      role: 'assistant',
      status: 'in_progress',
      content: [],
    }
    const ids = { item_id: item.id, output_index: index, content_index: 0 }
    push('response.output_item.added', { output_index: index, item })
    push('response.content_part.added', { ...ids, part })
    let text = ''
    function write(delta: string) {
      text += delta
      push('response.output_text.delta', { ...ids, delta })
    }
    function finish() {
      const done = { ...item, status: 'completed', content: [{ ...part, text }] }
      push('response.output_text.done', { ...ids, text })
      push('response.content_part.done', { ...ids, part: { ...part, text } })
      push('response.output_item.done', { output_index: index, item: done })
      response.output.push(done)
    }
    return { write, finish }
  }
  if (commentary) {
    const progress = message('commentary')
    progress.write(commentary)
    progress.finish()
  }
  const answer = message(commentary ? 'final_answer' : undefined)
  return {
    write: answer.write,
    complete(usage?: object) {
      answer.finish()
      push('response.completed', { response: { ...response, status: 'completed', usage } })
      writer.close()
    },
    incomplete(usage?: object) {
      push('response.incomplete', { response: { ...response, status: 'incomplete', usage } })
      writer.close()
    },
    drop() {
      writer.close()
    },
  }
}

function streamRequest(data: unknown = input) {
  const req = request(data)
  req.headers.set('accept', 'text/event-stream')
  return req
}

function readEvent(line: string) {
  expect(line).toMatch(/^data: [^\r\n]+$/)
  const payload = JSON.parse(line.slice(6))
  expect(payload.requestId).toBe(input.requestId)
  return payload
}

describe('streamed generation', () => {
  const item = {
    type: 'message',
    id: 'answer',
    status: 'completed',
    phase: 'final_answer',
    content: [{ type: 'output_text', text: JSON.stringify(sample) }],
  }
  const itemDone = { type: 'response.output_item.done', item }
  const completed = {
    type: 'response.completed',
    response: {
      status: 'completed',
      output: [] as object[],
      usage: { input_tokens: 95, output_tokens: 22 },
    },
  }
  async function sparseStream(events: object[]) {
    const body = events.map((event) => `data: ${JSON.stringify(event)}\n\n`).join('')
    vi.mocked(fetch).mockResolvedValueOnce(
      new Response(body, { headers: { 'Content-Type': 'text/event-stream' } }),
    )
    const response = await POST(streamRequest())
    return (await response.text()).trimEnd().split('\n\n').map(readEvent)
  }
  it.each(['gpt-5-mini', 'gpt-6.3-astra'])(
    'uses the complete final response despite missing start and item events for %s',
    async (model) => {
      vi.stubEnv('OPENAI_MODEL', model)
      const events = await sparseStream([
        { type: 'response.metadata', metadata: { progress: 0.3 } },
        { type: 'response.output_text.delta', item_id: 'answer', delta: '{"title":' },
        { ...completed, response: { ...completed.response, output: [item] } },
      ])
      expect(events.map((e) => e.type)).toEqual(['start', 'delta', 'done'])
      expect(events.at(-1)).toMatchObject({
        artifact: sample,
        usage: { inputTokens: 95, outputTokens: 22 },
      })
      const body = JSON.parse(String(vi.mocked(fetch).mock.calls[0][1]?.body))
      expect(body).toMatchObject({
        reasoning: { effort: 'low' },
        text: { verbosity: 'low', format: { strict: true } },
      })
    },
  )
  it('uses a finished message only when the complete event has empty output', async () => {
    const events = await sparseStream([itemDone, completed])
    expect(events.at(-1)).toMatchObject({ type: 'done', artifact: sample })
  })
  it.each([
    ['missing terminal', [itemDone], 'no_output'],
    [
      'deltas only',
      [
        { type: 'response.output_text.delta', item_id: 'answer', delta: JSON.stringify(sample) },
        completed,
      ],
      'no_output',
    ],
    [
      'incomplete item',
      [{ ...itemDone, item: { ...item, status: 'incomplete' } }, completed],
      'no_output',
    ],
    ['commentary', [{ ...itemDone, item: { ...item, phase: 'commentary' } }, completed], 'no_output'],
    [
      'invalid final output',
      [
        itemDone,
        {
          ...completed,
          response: {
            ...completed.response,
            output: [{ ...item, content: [{ type: 'output_text', text: '{}' }] }],
          },
        },
      ],
      'invalid_output',
    ],
  ] as const)('rejects %s without promoting partial data', async (_name, events, code) => {
    expect((await sparseStream([...events])).at(-1)).toMatchObject({ type: 'error', code })
  })

  it.each([
    ['complete', 'done'],
    ['incomplete', 'error'],
  ] as const)('sends usage only on the terminal %s event', async (end, expected) => {
    const upstream = openModelStream()
    const result = await POST(streamRequest())
    upstream.write(JSON.stringify(sample))
    upstream[end]({
      input_tokens: 710,
      output_tokens: 309,
      output_tokens_details: { reasoning_tokens: 77 },
    })
    const events = (await result.text()).trimEnd().split('\n\n').map(readEvent)
    for (const event of events.slice(0, -1)) expect(event).not.toHaveProperty('usage')
    expect(events.at(-1).type).toBe(expected)
    expect(events.at(-1).usage).toEqual({ inputTokens: 710, outputTokens: 309 })
  })

  it('keeps commentary out of the final JSON draft', async () => {
    const upstream = openModelStream('正在整理页面')
    const result = await POST(streamRequest())
    const json = JSON.stringify(sample)
    upstream.write(json.slice(0, 12))
    upstream.write(json.slice(12))
    upstream.complete()
    const events = (await result.text()).trimEnd().split('\n\n').map(readEvent)
    expect(events.map((event) => event.type)).toEqual(['start', 'delta', 'delta', 'done'])
    expect(
      events
        .slice(1, 3)
        .map((event) => event.text)
        .join(''),
    ).toBe(json)
    expect(events.at(-1).artifact).toEqual(sample)
    expect(events.at(-1)).not.toHaveProperty('usage')
  })

  it('forwards incremental JSON and sends one validated artifact on completion', async () => {
    const upstream = openModelStream()
    const target = { tag: 'main', selector: 'body > main:nth-of-type(1)' }
    const result = await POST(streamRequest({ ...input, target }))
    expect(result.headers.get('content-type')).toContain('text/event-stream')
    const reader = result.body!.pipeThrough(new TextDecoderStream()).getReader()
    const read = async () => readEvent((await reader.read()).value!.trimEnd())
    expect(await read()).toMatchObject({ type: 'start' })
    const json = JSON.stringify(sample, null, 2)
    upstream.write(json.slice(0, 18))
    expect(await read()).toMatchObject({ type: 'delta', text: json.slice(0, 18) })
    upstream.write(json.slice(18))
    upstream.complete()
    expect(await read()).toMatchObject({ type: 'delta', text: json.slice(18) })
    expect(await read()).toMatchObject({ type: 'done', artifact: sample })
    expect((await reader.read()).done).toBe(true)
    expect(fetch).toHaveBeenCalledTimes(1)
    const body = JSON.parse(String(vi.mocked(fetch).mock.calls[0][1]?.body))
    expect(JSON.parse(body.input)).toEqual({ prompt: input.prompt, base: input.base, target })
    expect(body).toMatchObject({ stream: true, text: { format: { type: 'json_schema', strict: true } } })
  })

  it.each(['cancel', 'timeout'])('aborts the upstream request on %s', async (reason) => {
    const deadline = new AbortController()
    vi.spyOn(AbortSignal, 'timeout').mockReturnValueOnce(deadline.signal)
    vi.mocked(fetch).mockImplementationOnce(
      (_url, options) =>
        new Promise((_resolve, reject) => {
          options?.signal?.addEventListener('abort', () =>
            reject(new DOMException('Aborted', 'AbortError')),
          )
        }),
    )
    const result = await POST(streamRequest())
    await vi.waitFor(() => expect(fetch).toHaveBeenCalledOnce(), { interval: 2 })
    const upstream = vi.mocked(fetch).mock.calls[0][1]?.signal
    expect(upstream?.aborted).toBe(false)
    if (reason === 'cancel') {
      await result.body!.cancel()
    } else {
      deadline.abort()
      const events = (await result.text()).trimEnd().split('\n\n').map(readEvent)
      expect(events.at(-1)).toMatchObject({ type: 'error', code: 'timeout' })
    }
    expect(upstream?.aborted).toBe(true)
  })

  it.each([
    ['incomplete', '{', 'incomplete'],
    ['complete', '{}', 'invalid_output'],
    ['complete', JSON.stringify({ ...sample, html: '<iframe></iframe>' }), 'unsupported'],
    ['drop', '{', 'no_output'],
  ] as const)('ends with a safe error on %s, %s', async (end, text, code) => {
    const upstream = openModelStream()
    const result = await POST(streamRequest())
    upstream.write(text)
    upstream[end]()
    const events = (await result.text()).trimEnd().split('\n\n').map(readEvent)
    expect(events.map((e) => e.type)).toEqual(['start', 'delta', 'error'])
    expect(events.at(-1)).toMatchObject({ code, message: expect.any(String) })
  })

  it('keeps preflight failures in JSON and hides upstream errors during streaming', async () => {
    const invalid = await POST(streamRequest({ ...input, records: [] }))
    expect(invalid.status).toBe(400)
    expect(invalid.headers.get('content-type')).toContain('application/json')
    vi.mocked(fetch).mockResolvedValueOnce(
      Response.json({ error: { message: 'provider detail' } }, { status: 429 }),
    )
    const result = await POST(streamRequest())
    const bytes = await result.text()
    expect(bytes).not.toContain('provider detail')
    expect(bytes.trimEnd().split('\n\n').map(readEvent).at(-1)).toMatchObject({
      type: 'error',
      code: 'upstream_quota',
    })
  })
})
