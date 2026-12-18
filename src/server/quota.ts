import { createHmac } from 'node:crypto'
import { Redis } from '@upstash/redis'
import { reserveBlobQuota } from './blob-quota'
import { matchesNodeOrigin, reserveNodeQuota } from './node-quota'

const WINDOW = 10 * 60
const DAY = 24 * 60 * 60
const PER_WINDOW = 6
const PER_DAY = 30
const LOCAL_PER_DAY = 60

// A single atomic check prevents parallel instances from overspending the last slot.
// Both fixed-window keys expire at the next boundary, measured in UTC.
const RESERVE = `
  for i = 1, 2 do
    if tonumber(redis.call('GET', KEYS[i]) or '0') >= tonumber(ARGV[i]) then
      return tonumber(ARGV[i + 2])
    end
  end
  for i = 1, 2 do
    if redis.call('INCR', KEYS[i]) == 1 then
      redis.call('EXPIRE', KEYS[i], ARGV[i + 2])
    end
  end
  return 0
`

function isLoopback(request: Request) {
  const url = new URL(request.url)
  const host = request.headers.get('host') ?? url.host
  return !process.env.VERCEL && /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i.test(host)
}

export function quotaConfigured(request: Request) {
  const origin = process.env.MORI_PUBLIC_ORIGIN
  if (origin !== undefined) return matchesNodeOrigin(request, origin)
  if (process.env.MORI_NETLIFY === '1') return Boolean(process.env.RATE_LIMIT_SALT?.trim())
  return (
    isLoopback(request) ||
    Boolean(
      process.env.UPSTASH_REDIS_REST_URL?.trim() &&
      process.env.UPSTASH_REDIS_REST_TOKEN?.trim() &&
      process.env.RATE_LIMIT_SALT?.trim(),
    )
  )
}

let local = { window: -1, hits: 0, day: -1, total: 0 }

/** Reserve one model call. A positive result is a Retry-After value in seconds. */
export async function reserve(request: Request) {
  const now = Math.floor(Date.now() / 1000)
  const window = Math.floor(now / WINDOW)
  const day = Math.floor(now / DAY)
  const windowWait = WINDOW - (now % WINDOW)
  const dayWait = DAY - (now % DAY)

  const limits = { day, window, dayWait, windowWait, perWindow: PER_WINDOW, perDay: PER_DAY }
  const origin = process.env.MORI_PUBLIC_ORIGIN
  if (origin !== undefined) {
    if (!matchesNodeOrigin(request, origin)) throw new Error('Invalid public origin')
    return reserveNodeQuota(origin, limits)
  }
  if (process.env.MORI_NETLIFY === '1') return reserveBlobQuota(request, limits)

  if (isLoopback(request)) {
    if (day !== local.day) local = { window, day, total: 0, hits: 0 }
    if (window !== local.window) local = { ...local, window, hits: 0 }
    if (local.total >= LOCAL_PER_DAY) return dayWait
    if (local.hits >= PER_WINDOW) return windowWait
    local.hits++
    local.total++
    return 0
  }

  // Only trust a proxy that overwrites forwarded IPs. Other hosts share one bucket.
  const ip = process.env.VERCEL ? request.headers.get('x-vercel-forwarded-for')?.split(',')[0] : null
  const client = createHmac('sha256', process.env.RATE_LIMIT_SALT!)
    .update(ip?.trim() || 'shared')
    .digest('hex')
  const redis = Redis.fromEnv({ retry: false, signal: AbortSignal.timeout(3000) })
  const wait = await redis.eval(
    RESERVE,
    [`mori:day:${day}`, `mori:window:${window}:${client}`],
    [PER_DAY, PER_WINDOW, dayWait, windowWait],
  )
  if (typeof wait !== 'number' || !Number.isInteger(wait) || wait < 0)
    throw new Error('Invalid quota result')
  return wait
}
