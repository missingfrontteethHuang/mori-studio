import { mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GET, POST } from '@/app/api/generate/route'
import { handleGeneration } from '@/server/handler'
import { reserve } from '@/server/quota'

const host = 'app.example'
const origin = 'https://' + host
const local = 'http://127.0.0.1:10000/api/generate'
let dir: string

function request() {
  return new Request(local, {
    method: 'POST',
    headers: { origin, host, 'content-type': 'application/json' },
    body: JSON.stringify({ requestId: 'task', prompt: '待办清单', base: null }),
  })
}

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'mori-test-'))
  vi.stubEnv('TMPDIR', dir)
  vi.stubEnv('MORI_PUBLIC_ORIGIN', origin)
  vi.stubEnv('MORI_NETLIFY', '')
  vi.stubEnv('VERCEL', '')
  vi.stubEnv('RATE_LIMIT_SALT', '')
  vi.stubEnv('UPSTASH_REDIS_REST_URL', '')
  vi.stubEnv('OPENAI_API_KEY', 'test-key')
  vi.stubGlobal('fetch', vi.fn())
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(Date.UTC(2026, 0, 2, 0, 0, 15))
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.useRealTimers()
  rmSync(dir, { recursive: true, force: true })
})

describe('单实例公网限流', () => {
  it('允许 HTTPS 代理保留原始 Host，查询配置时不写入磁盘', async () => {
    const query = new Request(local, { headers: { host } })
    vi.stubEnv('OPENAI_MODEL', 'ignored-model')
    expect(await GET(query).json()).toMatchObject({ enabled: true, model: 'gpt-6.3-astra' })
    expect(readdirSync(dir)).toEqual([])
    const result = await handleGeneration(request(), async () => new Response(null, { status: 202 }))
    expect(result.status).toBe(202)
    const folder = join(dir, readdirSync(dir)[0])
    const file = join(folder, 'counts.json')
    expect(statSync(folder).mode & 0o777).toBe(0o700)
    expect(statSync(file).mode & 0o777).toBe(0o600)
    expect(JSON.parse(readFileSync(file, 'utf8'))).toEqual({
      day: Math.floor(Date.now() / 86_400_000),
      window: Math.floor(Date.now() / 600_000),
      total: 1,
      hits: 1,
    })
  })

  it('严格匹配 Host 和 Origin，拒绝回环地址与不完整配置', async () => {
    for (const [name, value] of [
      ['host', 'localhost:10000'],
      ['host', ''],
      ['origin', ''],
      ['origin', 'http://app.example'],
      ['origin', 'https://other.example'],
    ]) {
      const req = request()
      if (value) req.headers.set(name, value)
      else req.headers.delete(name)
      req.headers.set('x-forwarded-host', host)
      expect((await POST(req)).status).toBe(403)
    }
    for (const invalid of ['', 'https://127.0.0.1', 'https://app.localhost', origin + '/', 'oops']) {
      vi.stubEnv('MORI_PUBLIC_ORIGIN', invalid)
      expect(await GET(new Request(local)).json()).toMatchObject({ enabled: false })
      expect((await POST(request())).status).toBe(403)
    }
    expect(fetch).not.toHaveBeenCalled()
    expect(readdirSync(dir)).toEqual([])
  })

  it('所有地址并发共享 6 次，重载后仍受日上限约束并在 UTC 零点重置', async () => {
    const waits = await Promise.all(
      Array.from({ length: 10 }, (_, i) => {
        const req = request()
        req.headers.set('x-forwarded-for', '192.0.2.' + i)
        return reserve(req)
      }),
    )
    expect(waits.filter((value) => value === 0)).toHaveLength(6)
    expect(waits.filter((value) => value === 585)).toHaveLength(4)
    vi.resetModules()
    const relaunched = await import('@/server/quota')
    expect(await relaunched.reserve(request())).toBe(585)
    for (let i = 0; i < 4; i++) {
      vi.setSystemTime(Date.now() + 600_000)
      for (let j = 0; j < 6; j++) expect(await reserve(request())).toBe(0)
    }
    vi.setSystemTime(Date.UTC(2026, 0, 2, 23, 59, 45))
    const denied = await POST(request())
    expect(denied.status).toBe(429)
    expect(denied.headers.get('retry-after')).toBe('15')
    vi.setSystemTime(Date.UTC(2026, 0, 3))
    expect(await reserve(request())).toBe(0)
    expect(fetch).not.toHaveBeenCalled()
  })

  it('计数文件损坏时停止调用', async () => {
    expect(await reserve(request())).toBe(0)
    writeFileSync(join(dir, readdirSync(dir)[0], 'counts.json'), '{}')
    const res = await POST(request())
    expect(res.status).toBe(503)
    expect(await res.json()).toMatchObject({ code: 'quota_unavailable' })
    expect(fetch).not.toHaveBeenCalled()
  })
})
