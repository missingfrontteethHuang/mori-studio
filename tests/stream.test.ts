import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cloud, readDraft, readStream } from '@/browser/stream'
const artifact = {
  title: '记账本',
  html: '<button>确认</button>',
  css: '',
  js: '',
  fields: [],
  summary: '记一笔',
}
function events(items: Record<string, unknown>[]) {
  const str = items.map((o) => 'data: ' + JSON.stringify({ requestId: 'r', ...o }) + '\r\n\r\n').join('')
  const stream = new ReadableStream({
    start(controller) {
      for (const b of new TextEncoder().encode(str)) controller.enqueue(Uint8Array.of(b))
      controller.close()
    },
  })
  return new Response(stream, { headers: { 'Content-Type': 'text/event-stream; charset=utf-8' } })
}
it('parses fragmented UTF-8 and shows only a draft until validation', async () => {
  const drafts: string[] = []
  expect(
    await readStream(
      events([
        { type: 'start' },
        { type: 'delta', text: '{"html":"<div>晚餐' },
        { type: 'done', artifact },
      ]),
      'r',
      (d) => drafts.push(d.content),
    ),
  ).toEqual(artifact)
  expect(drafts).toEqual(['<div>晚餐'])
  expect(readDraft('{"html":"完成","css":"body{')).toMatchObject({ file: 'style.css', content: 'body{' })
})
it.each([
  [{ type: 'delta', text: JSON.stringify(artifact) }, '中断'],
  [{ type: 'error', message: '不支持' }, '不支持'],
  [{ type: 'done', artifact, requestId: 'other' }, '已变化'],
  [{ type: 'done', artifact: { ...artifact, title: '' } }, '页面为空'],
] as const)('rejects invalid stream %o', async (event, text) => {
  await expect(readStream(events([event]), 'r', () => {})).rejects.toThrow(text)
})
it('shows errors returned before streaming', async () => {
  await expect(
    readStream(Response.json({ message: '请稍后重试' }, { status: 429 }), 'r', () => {}),
  ).rejects.toThrow('请稍后重试')
})

it('reports one usage reading per call, ignoring draft events and absent provider data', async () => {
  const onUsage = vi.fn()
  const usage = { inputTokens: 110, outputTokens: 38 }
  const repairUsage = { inputTokens: 220, outputTokens: 54 }
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockResolvedValueOnce(
        events([
          { type: 'delta', text: '{', usage },
          { type: 'done', artifact, usage },
        ]),
      )
      .mockResolvedValueOnce(Response.json({ ok: true, requestId: 'r', artifact, usage: repairUsage }))
      .mockResolvedValueOnce(events([{ type: 'done', artifact }])),
  )
  try {
    for (let i = 0; i < 3; i++) {
      const result = await cloud(
        { prompt: '生成', requestId: 'r', base: null },
        new AbortController().signal,
        () => {},
        onUsage,
      )
      expect(result).toEqual(artifact)
    }
    expect(onUsage.mock.calls).toEqual([[usage], [repairUsage]])
  } finally {
    vi.unstubAllGlobals()
  }
})

it('ignores partial, malformed, and stale usage reports', async () => {
  const onUsage = vi.fn()
  const usage = { inputTokens: 9, outputTokens: 22 }
  for (const invalid of [
    { outputTokens: 2 },
    { ...usage, inputTokens: -1 },
    { ...usage, outputTokens: 3.4 },
  ]) {
    await readStream(events([{ type: 'done', artifact, usage: invalid }]), 'r', () => {}, onUsage)
  }
  await expect(
    readStream(events([{ type: 'done', artifact, usage }]), 'other', () => {}, onUsage),
  ).rejects.toThrow('已变化')
  expect(onUsage).not.toHaveBeenCalled()
  await expect(
    readStream(events([{ type: 'error', message: '模型拒绝', usage }]), 'r', () => {}, onUsage),
  ).rejects.toThrow('模型拒绝')
  expect(onUsage.mock.calls).toEqual([[usage]])
})

describe('202 background jobs', () => {
  const job = '295f2037-00d3-48d4-96b1-5bbf1d4540d9'
  const input = { requestId: 'r', prompt: '测试', base: null }
  const accepted = () => Response.json({ job, requestId: 'r' }, { status: 202 })
  const usage = { inputTokens: 15, outputTokens: 42 }
  const fetchJob = vi.fn<typeof fetch>()
  beforeEach(() => {
    vi.useFakeTimers()
    vi.stubGlobal('fetch', fetchJob.mockReset())
  })
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('polls with a private header and treats deltas as cumulative snapshots', async () => {
    const onUsage = vi.fn(),
      onDraft = vi.fn()
    const first = '{"html":"用'
    const second = first + '户'
    fetchJob.mockResolvedValueOnce(accepted())
    for (const event of [
      { type: 'start' },
      { type: 'delta', text: first, usage },
      { type: 'delta', text: first },
      { type: 'delta', text: second },
      { type: 'done', usage, artifact },
    ])
      fetchJob.mockResolvedValueOnce(Response.json({ requestId: 'r', ...event }))
    const result = cloud(input, new AbortController().signal, onDraft, onUsage)
    await vi.advanceTimersByTimeAsync(1999)
    expect(fetchJob).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(8001)
    expect(await result).toEqual(artifact)
    expect(fetchJob).toHaveBeenCalledTimes(6)
    for (const [url, options] of fetchJob.mock.calls.slice(1)) {
      expect(url).toBe('/api/generate')
      expect(options).toMatchObject({ method: 'GET', cache: 'no-store', headers: { 'X-Mori-Job': job } })
    }
    expect(onDraft.mock.calls).toEqual([[readDraft(first)], [readDraft(second)]])
    expect(onUsage.mock.calls).toEqual([[usage]])
  })

  it.each([
    [{ type: 'done', artifact, requestId: 'stale', usage }, '已变化'],
    [{ type: 'done', artifact: { ...artifact, html: '' } }, '页面为空'],
    [{ type: 'delta', text: 23 }, '无法识别'],
    [{ type: 'delta', text: 'x'.repeat(96 * 1024 + 1) }, '过长'],
  ] as const)('rejects incorrect polling replies (%#)', async (event, message) => {
    fetchJob.mockResolvedValueOnce(Response.json({ requestId: 'r', ...event }))
    const onUsage = vi.fn()
    const failure = expect(readStream(accepted(), 'r', vi.fn(), onUsage)).rejects.toThrow(message)
    await vi.advanceTimersByTimeAsync(2000)
    await failure
    expect(onUsage).not.toHaveBeenCalled()
  })

  it('rejects a bad job identifier or a stale acknowledgment before polling', async () => {
    for (const ack of [
      { job: 'not-a-job-id', requestId: 'r' },
      { job, requestId: 'other' },
    ]) {
      await expect(readStream(Response.json(ack, { status: 202 }), 'r', vi.fn())).rejects.toThrow('任务')
    }
    expect(fetchJob).not.toHaveBeenCalled()
  })

  it('surfaces errors and usage from the final status', async () => {
    const onUsage = vi.fn()
    fetchJob.mockResolvedValueOnce(
      Response.json({ type: 'error', requestId: 'r', message: '模型拒绝', usage }),
    )
    const failure = expect(readStream(accepted(), 'r', vi.fn(), onUsage)).rejects.toThrow('模型拒绝')
    await vi.advanceTimersByTimeAsync(2000)
    await failure
    expect(onUsage.mock.calls).toEqual([[usage]])
  })

  it('explains an expired job when the host returns a non-JSON error page', async () => {
    fetchJob.mockResolvedValueOnce(new Response('Gone', { status: 410 }))
    const failure = expect(readStream(accepted(), 'r', vi.fn())).rejects.toThrow('生成任务已过期')
    await vi.advanceTimersByTimeAsync(2000)
    await failure
  })

  it('cancels during a wait even if cleanup is offline', async () => {
    const controller = new AbortController()
    fetchJob.mockResolvedValueOnce(accepted()).mockRejectedValueOnce(new TypeError('offline'))
    const failure = expect(cloud(input, controller.signal, vi.fn())).rejects.toMatchObject({
      name: 'AbortError',
    })
    await vi.advanceTimersByTimeAsync(1500)
    controller.abort()
    await failure
    await vi.advanceTimersByTimeAsync(5000)
    expect(fetchJob.mock.calls.map(([, o]) => o?.method)).toEqual(['POST', 'DELETE'])
    expect(fetchJob).toHaveBeenLastCalledWith(
      '/api/generate',
      expect.objectContaining({ headers: { 'X-Mori-Job': job } }),
    )
  })

  it('shares the 195-second deadline with in-flight polls and cancels the job independently', async () => {
    const clock = new AbortController()
    const timeout = vi.spyOn(AbortSignal, 'timeout').mockReturnValue(clock.signal)
    fetchJob
      .mockResolvedValueOnce(accepted())
      .mockImplementationOnce(
        (_, options) =>
          new Promise((_, reject) => {
            options!.signal!.addEventListener('abort', () => reject(options!.signal!.reason))
          }),
      )
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
    const failure = expect(cloud(input, new AbortController().signal, vi.fn())).rejects.toThrow('超时')
    await vi.advanceTimersByTimeAsync(2000)
    expect(timeout.mock.calls).toEqual([[195000]])
    clock.abort()
    await failure
    expect(fetchJob.mock.calls.map(([, o]) => o?.method)).toEqual(['POST', 'GET', 'DELETE'])
    const cleanup = fetchJob.mock.calls.at(-1)![1]
    expect(cleanup?.signal?.aborted).toBeFalsy()
    expect(cleanup?.headers).toEqual({ 'X-Mori-Job': job })
  })
})
