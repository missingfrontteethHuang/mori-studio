import { createHash, createHmac, randomUUID, timingSafeEqual } from 'node:crypto'
import { getStore } from '@netlify/blobs'
import { z } from 'zod'
import { requestSchema, type GenerateRequest } from '@/core/contracts'
import { generate, ModelError } from './model'

const payload = z
  .object({
    ticket: z.uuidv4(),
    issuedAt: z.number().int().positive(),
    input: requestSchema,
    model: z.string().min(1),
  })
  .strict()

const DISPATCH_MS = 60_000
const EXPIRY_MS = 5 * 60_000
const SIGNATURE = 'x-mori-signature'

function jobs() {
  return getStore({
    name: 'mori-jobs',
    consistency: 'strong',
    fetch: (url, init) => fetch(url, { ...init, cache: 'no-store', signal: AbortSignal.timeout(5000) }),
  })
}

function reply(data: object, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } })
}

function signature(raw: string, salt: string) {
  return createHmac('sha256', salt).update('mori-background-v1\n').update(raw).digest()
}

// The ticket is a read-once capability. Keep it out of stored keys and telemetry.
function keyFor(ticket: string) {
  return createHash('sha256').update(ticket).digest('hex')
}

export async function enqueue(input: GenerateRequest, model: string, origin: string): Promise<Response> {
  const ticket = randomUUID()
  const key = keyFor(ticket)
  const issuedAt = Date.now()
  const { requestId } = input
  const unavailable = () =>
    reply(
      {
        ok: false,
        code: 'dispatch',
        requestId,
        message: '后台任务暂时无法启动，请稍后再试。',
      },
      503,
    )
  const salt = process.env.RATE_LIMIT_SALT?.trim()
  if (!salt) return unavailable()
  let queued = false
  try {
    const url = new URL('/.netlify/functions/mori-background', origin)
    if (url.protocol !== 'https:' || url.username || url.password) return unavailable()
    const store = jobs()
    const result = await store.setJSON(
      key,
      { type: 'start', requestId, issuedAt, queued: true },
      { onlyIfNew: true },
    )
    if (!result.modified) return unavailable()
    queued = true
    const body = JSON.stringify({ ticket, issuedAt, input, model })
    const ack = await fetch(url, {
      method: 'POST',
      body,
      redirect: 'error',
      cache: 'no-store',
      signal: AbortSignal.timeout(7000),
      headers: {
        'Content-Type': 'application/json',
        [SIGNATURE]: signature(body, salt).toString('hex'),
      },
    })
    if (ack.status !== 202) throw new Error('Background function did not accept the request')
    return reply({ job: ticket, requestId }, 202)
  } catch {
    if (queued)
      await jobs()
        .delete(key)
        .catch(() => {})
    return unavailable()
  }
}

async function verify(request: Request) {
  const salt = process.env.RATE_LIMIT_SALT?.trim()
  const mac = request.headers.get(SIGNATURE) ?? ''
  if (!salt || request.method !== 'POST' || !/^[0-9a-f]{64}$/.test(mac)) return
  const raw = await request.text()
  if (!timingSafeEqual(signature(raw, salt), Buffer.from(mac, 'hex'))) return
  const job = payload.parse(JSON.parse(raw))
  const age = Date.now() - job.issuedAt
  if (age >= -5000 && age <= DISPATCH_MS) return job
}

const ack = () => new Response(null, { status: 204 })

export async function worker(request: Request): Promise<Response> {
  const job = await verify(request).catch(() => undefined)
  if (!job) return new Response(null, { status: 403 })
  const { ticket, issuedAt, input, model } = job
  const { requestId } = input
  const key = keyFor(ticket)
  const store = jobs()
  const slot = await store.getWithMetadata(key, { type: 'json' })
  if (!slot?.data?.queued || slot.data.requestId !== requestId || slot.data.issuedAt !== issuedAt)
    return ack()
  if (!slot.etag) return new Response(null, { status: 503 })

  // Only the dispatch that replaces the queued version may call the model.
  const start = { type: 'start', requestId, issuedAt }
  const claim = await store.setJSON(key, start, { onlyIfMatch: slot.etag })
  if (!claim.modified) return ack()
  const controller = new AbortController()
  let draft = ''
  let saved = ''
  let pending: Promise<void> | undefined

  // The worker is the sole writer. Deletion signals cancellation; conditional
  // writes ensure a slow progress update can never recreate a cancelled job.
  async function update(status?: object) {
    const etag = (await store.getMetadata(key))?.etag
    if (!etag) {
      controller.abort()
      return false
    }
    if (!status) return true
    const write = await store.setJSON(key, { ...status, requestId, issuedAt }, { onlyIfMatch: etag })
    if (!write.modified) controller.abort()
    return write.modified
  }
  const timer = setInterval(() => {
    if (pending) return
    const text = draft
    pending = update(text === saved ? undefined : { type: 'delta', text })
      .then(() => {
        saved = text
      })
      .catch(() => {
        /* A transient snapshot error should not interrupt generation. */
      })
      .finally(() => {
        pending = undefined
      })
  }, 3000)
  let terminal
  try {
    const result = await generate(input, model, controller.signal, (text) => {
      draft += text
    })
    terminal = { type: 'done', ...result }
  } catch (error) {
    terminal =
      error instanceof ModelError
        ? { type: 'error', code: error.code, message: error.message, usage: error.usage }
        : { type: 'error', code: 'provider', message: '生成失败，请稍后重试。' }
  } finally {
    clearInterval(timer)
    await pending
  }
  if (controller.signal.aborted || !(await update(terminal))) return ack()

  // Blobs has no TTL. Normally the client consumes the result immediately.
  // Give abandoned jobs one minute for collection, after model work has ended.
  await new Promise((resolve) => setTimeout(resolve, 5000))
  if (await store.getMetadata(key)) {
    await new Promise((resolve) => setTimeout(resolve, 55_000))
    await store.delete(key)
  }
  return ack()
}

export async function poll(ticket: string, cancel: boolean): Promise<Response> {
  const missing = () => reply({ type: 'error', code: 'expired', message: '任务不存在或已过期。' }, 404)
  if (!z.uuidv4().safeParse(ticket).success) return missing()
  const key = keyFor(ticket)
  try {
    const store = jobs()
    const slot = await store.get(key, { type: 'json' })
    if (!slot) return missing()
    const { queued, issuedAt, ...status } = slot
    if (Date.now() - issuedAt > EXPIRY_MS) {
      await store.delete(key)
      return missing()
    }
    if (cancel || status.type === 'done' || status.type === 'error') await store.delete(key)
    if (cancel)
      return reply({
        type: 'error',
        code: 'cancelled',
        requestId: status.requestId,
        message: '本次生成已取消。',
      })
    return reply(status)
  } catch {
    return reply({ type: 'error', code: 'unavailable', message: '暂时无法读取任务，请稍后重试。' }, 503)
  }
}
