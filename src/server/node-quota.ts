import { createHash, randomUUID } from 'node:crypto'
import { lstatSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { z } from 'zod'

// The reverse proxy terminates TLS. Trust only the configured public name, never forwarding headers.
export function matchesNodeOrigin(request: Request, origin: string) {
  if (process.env.VERCEL || process.env.MORI_NETLIFY === '1' || !URL.canParse(origin)) return false
  const url = new URL(origin)
  const source = request.headers.get('origin')
  return (
    origin === url.origin &&
    url.protocol === 'https:' &&
    !url.port &&
    z.hostname().safeParse(url.hostname).success &&
    /\.[a-z][a-z0-9-]*$/.test(url.hostname) &&
    !url.hostname.endsWith('.localhost') &&
    request.headers.get('host') === url.hostname &&
    (source === origin || (source === null && request.method === 'GET'))
  )
}

const counters = z
  .object({
    day: z.number().int().nonnegative(),
    window: z.number().int().nonnegative(),
    hits: z.number().int().positive(),
    total: z.number().int().positive(),
  })
  .strict()
  .refine((value) => value.hits <= value.total)

type Limits = {
  day: number
  window: number
  dayWait: number
  windowWait: number
  perDay: number
  perWindow: number
}

// Single Node process only. No yield between reading and replacing the tiny counter file.
// Files outlive a process restart on the same disk. A replacement container starts fresh.
export function reserveNodeQuota(origin: string, limits: Limits) {
  const id = createHash('sha256').update(origin).digest('hex').slice(0, 24)
  const dir = join(tmpdir(), 'mori-quota-' + id)
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  const info = lstatSync(dir)
  if (!info.isDirectory() || info.uid !== process.getuid?.() || (info.mode & 0o077) !== 0)
    throw new Error('Invalid quota directory')

  const file = join(dir, 'counts.json')
  const { day, window, dayWait, windowWait, perDay, perWindow } = limits
  let total = 0
  let hits = 0
  try {
    const state = counters.parse(JSON.parse(readFileSync(file, 'utf8')))
    if (state.day > day || state.window > window) throw new Error('Stale quota clock')
    if (state.day === day) total = state.total
    if (state.window === window) hits = state.hits
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
  }
  if (total >= perDay) return dayWait
  if (hits >= perWindow) return windowWait

  const temp = join(dir, randomUUID())
  writeFileSync(temp, JSON.stringify({ day, window, hits: hits + 1, total: total + 1 }), {
    mode: 0o600,
    flag: 'wx',
    flush: true,
  })
  renameSync(temp, file)
  return 0
}
