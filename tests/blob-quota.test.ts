import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GET, POST } from '@/app/api/generate/route'
import { quotaConfigured, reserve } from '@/server/quota'

const origin = 'http://localhost:3000'
const strong = 'https://strong.invalid'

function request(ip = '192.0.2.55') {
  return new Request(origin + '/api/generate', {
    method: 'POST',
    headers: { origin, 'content-type': 'application/json', 'x-mori-client-ip': ip },
    body: JSON.stringify({ requestId: 'test', base: null, prompt: '待办清单' }),
  })
}

// Use the installed Netlify client against an in-memory conditional HTTP store.
// Multiple callers may read the same version, but only one write can match its ETag.
function backend() {
  let version = 0
  let conflicts = 0
  let value = ''
  const etag = () => '"' + version + '"'
  vi.mocked(fetch).mockImplementation(async (input, init) => {
    const url = new URL(String(input))
    if (url.origin !== strong) throw new Error('Unexpected network destination')
    if (init?.method?.toLowerCase() === 'get') {
      return value
        ? new Response(value, { headers: { etag: etag() } })
        : new Response(null, { status: 404 })
    }
    const headers = new Headers(init?.headers)
    const matches = version ? headers.get('if-match') === etag() : headers.get('if-none-match') === '*'
    if (!matches) {
      conflicts++
      return new Response(null, { status: 412 })
    }
    version++
    value = String(init?.body)
    return new Response(null, { headers: { etag: etag() } })
  })
  return {
    snapshot: () => JSON.parse(value),
    count: () => version,
    conflicts: () => conflicts,
  }
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(Date.UTC(2026, 0, 2, 12, 0, 15))
  vi.stubGlobal('fetch', vi.fn())
  vi.stubGlobal(
    'netlifyBlobsContext',
    btoa(
      JSON.stringify({
        siteID: 'test-site',
        token: 'test-token',
        edgeURL: 'https://cache.invalid',
        uncachedEdgeURL: strong,
      }),
    ),
  )
  vi.stubEnv('MORI_NETLIFY', '1')
  vi.stubEnv('MORI_PUBLIC_ORIGIN', undefined)
  vi.stubEnv('RATE_LIMIT_SALT', 'test-salt')
  vi.stubEnv('VERCEL', '')
  vi.stubEnv('UPSTASH_REDIS_REST_URL', '')
  vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', '')
  vi.stubEnv('OPENAI_API_KEY', 'test-key')
  vi.stubEnv('OPENAI_BASE_URL', 'https://model.invalid/v1')
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('Netlify Blobs 公网限流', () => {
  it('启用时跳过本地回环分支，无需 Redis，仍要求盐值和平台注入的有效 IP', async () => {
    expect(quotaConfigured(request())).toBe(true)
    expect(await GET(request()).json()).toMatchObject({ enabled: true })
    const invalid = request('')
    invalid.headers.set('x-vercel-forwarded-for', '192.0.2.55')
    invalid.headers.set('x-forwarded-for', '192.0.2.55')
    expect((await POST(invalid)).status).toBe(503)
    expect((await POST(request('not-an-ip'))).status).toBe(503)
    vi.stubEnv('RATE_LIMIT_SALT', ' ')
    expect(quotaConfigured(request())).toBe(false)
    expect((await POST(request())).status).toBe(503)
    expect(fetch).not.toHaveBeenCalled()
  })

  it('同 IP 的并发创建和更新最多放行六次，窗口更替后不再沿用旧标识', async () => {
    const store = backend()
    const results = await Promise.all(Array.from({ length: 10 }, () => reserve(request())))
    expect(results.filter((wait) => wait === 0)).toHaveLength(6)
    expect(results.filter((wait) => wait === 585)).toHaveLength(4)
    expect(store.conflicts()).toBeGreaterThan(0)
    const limited = await POST(request())
    expect(limited.status).toBe(429)
    expect(limited.headers.get('retry-after')).toBe('585')
    expect(await reserve(request('2001:db8::1'))).toBe(0)
    const before = store.snapshot()
    expect(before.total).toBe(7)
    expect(new Set(before.clients).size).toBe(2)
    vi.setSystemTime(Date.UTC(2026, 0, 2, 12, 10))
    expect(await reserve(request())).toBe(0)
    const next = store.snapshot()
    expect(next.total).toBe(8)
    expect(next.clients).toHaveLength(1)
    expect(before.clients).not.toContain(next.clients[0])
    for (const [url, init] of vi.mocked(fetch).mock.calls) {
      expect(new URL(String(url)).origin).toBe(strong)
      expect(String(url) + String(init?.body)).not.toMatch(/192\.0\.2|2001:db8|test-salt/)
    }
  })

  it('不同 IP 争用最后一个日配额时只放行一次，UTC 午夜后重置', async () => {
    const store = backend()
    for (let i = 1; i <= 29; i++) expect(await reserve(request('192.0.2.' + i))).toBe(0)
    vi.setSystemTime(Date.UTC(2026, 0, 2, 23, 59, 30))
    const results = await Promise.all([reserve(request('192.0.2.30')), reserve(request('192.0.2.31'))])
    expect(results.sort()).toEqual([0, 30])
    expect(store.conflicts()).toBe(1)
    expect(store.count()).toBe(30)
    expect(await reserve(request())).toBe(30)
    vi.setSystemTime(Date.UTC(2026, 0, 3))
    expect(await reserve(request())).toBe(0)
    expect(store.snapshot().total).toBe(1)
  })

  it('存储读取错误、缺少 ETag 或数据损坏时停止付费生成', async () => {
    for (const response of [
      new Response(null, { status: 403 }),
      Response.json({}),
      Response.json({ total: 'invalid' }, { headers: { etag: '"1"' } }),
    ]) {
      vi.mocked(fetch).mockResolvedValueOnce(response)
      const denied = await POST(request())
      expect(denied.status).toBe(503)
      expect(await denied.json()).toMatchObject({ code: 'quota_unavailable' })
    }
    expect(fetch).toHaveBeenCalledTimes(3)
  })

  it('写入失败时不转发给模型', async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(new Response(null, { status: 404 }))
      .mockResolvedValueOnce(new Response(null, { status: 403 }))
    const failed = await POST(request())
    expect(failed.status).toBe(503)
    expect(await failed.json()).toMatchObject({ code: 'quota_unavailable' })
    expect(fetch).toHaveBeenCalledTimes(2)
  })

  it('存储响应超时即停止，延迟返回的数据无法触发写入或模型请求', async () => {
    const timeout = new AbortController()
    vi.spyOn(AbortSignal, 'timeout').mockReturnValueOnce(timeout.signal)
    let resume!: (response: Response) => void
    vi.mocked(fetch).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resume = resolve
        }),
    )
    const result = POST(request())
    await vi.waitFor(() => expect(fetch).toHaveBeenCalledOnce(), { interval: 2 })
    timeout.abort()
    expect((await result).status).toBe(503)
    resume(new Response(null, { status: 404 }))
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(fetch).toHaveBeenCalledOnce()
  })
})
