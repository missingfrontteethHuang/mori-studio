import { createHmac } from 'node:crypto'
import { isIP } from 'node:net'
import { getStore } from '@netlify/blobs'
import { z } from 'zod'

type WindowLimits = {
  day: number
  window: number
  dayWait: number
  windowWait: number
  perDay: number
  perWindow: number
}

// One site-wide object. A new window drops the old client IDs on the next successful write.
const KEY = 'reservations'
const snapshot = z
  .object({
    day: z.number().int().nonnegative(),
    window: z.number().int().nonnegative(),
    total: z.number().int().positive(),
    clients: z.array(z.string().regex(/^[a-f0-9]{32}$/)).nonempty(),
  })
  .strict()
  .refine((data) => data.clients.length <= data.total)

export async function reserveBlobQuota(request: Request, limits: WindowLimits) {
  const salt = process.env.RATE_LIMIT_SALT?.trim()
  const ip = request.headers.get('x-mori-client-ip')?.trim()
  if (!salt || !ip || !isIP(ip)) throw new Error('Missing trusted quota context')

  const { day, window, dayWait, windowWait, perDay, perWindow } = limits
  const client = createHmac('sha256', salt)
    .update(window + ':' + ip)
    .digest('hex')
    .slice(0, 32)
  const signal = AbortSignal.timeout(4000)
  const store = getStore({
    name: 'mori-quota',
    consistency: 'strong',
    fetch: (input, init) => fetch(input, { ...init, signal, cache: 'no-store' }),
  })
  // The SDK can sleep between retries even after its fetch signal is aborted.
  const deadline = new Promise<never>((_, reject) => {
    signal.addEventListener('abort', () => reject(signal.reason), { once: true })
  })

  // A winning conditional write consumes both budgets. Re-read after each race.
  // There can be at most perDay successful competing writes before a daily refusal.
  for (let attempt = 0; attempt <= perDay; attempt++) {
    signal.throwIfAborted()
    const current = await Promise.race([store.getWithMetadata(KEY, { type: 'json' }), deadline])
    if (current && (!current.etag?.trim() || current.etag.trim() === '*'))
      throw new Error('Invalid quota ETag')
    const state = current ? snapshot.parse(current.data) : null
    if (state && (state.day > day || state.window > window)) throw new Error('Stale quota clock')
    const total = state?.day === day ? state.total : 0
    if (total >= perDay) return dayWait
    const clients = state?.window === window ? state.clients : []
    if (clients.filter((id) => id === client).length >= perWindow) return windowWait

    const next = { day, window, total: total + 1, clients: [...clients, client] }
    const condition = current ? { onlyIfMatch: current.etag } : { onlyIfNew: true }
    const result = await Promise.race([store.setJSON(KEY, next, condition), deadline])
    if (result.modified === true) return 0
    if (result.modified !== false) throw new Error('Invalid quota result')
  }
  throw new Error('Quota update contention')
}
