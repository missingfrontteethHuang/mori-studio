import { requestSchema, validateArtifact, type GenerateRequest } from '@/core/contracts'
import { generate, ModelError } from '@/server/model'
import { quotaConfigured, reserve } from '@/server/quota'
import { matchesNodeOrigin } from '@/server/node-quota'

const MAX_BYTES = 96 * 1024

function configuration(request: Request) {
  if (!process.env.OPENAI_API_KEY?.trim()) {
    return { enabled: false, model: null, reason: '服务端尚未配置 OpenAI API 密钥。' }
  }
  if (!quotaConfigured(request)) {
    return { enabled: false, model: null, reason: '公开访问需要先配置共享限流。' }
  }
  return {
    enabled: true,
    model: process.env.MORI_PUBLIC_ORIGIN
      ? 'gpt-6.3-astra'
      : process.env.OPENAI_MODEL?.trim() || 'gpt-6.3-astra',
  }
}

function json(body: object, status = 200, retryAfter?: number) {
  const headers = new Headers({ 'Cache-Control': 'no-store' })
  if (retryAfter) headers.set('Retry-After', String(retryAfter))
  return Response.json(body, { status, headers })
}

export function GET(request: Request) {
  return json(configuration(request))
}

// Only the terminal "done" event contains a validated, executable artifact.
function streamResponse(input: GenerateRequest, model: string, signal: AbortSignal) {
  const stopped = new AbortController()
  const encoder = new TextEncoder()
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      function send(event: object) {
        if (stopped.signal.aborted) return
        const json = JSON.stringify({ ...event, requestId: input.requestId })
        controller.enqueue(encoder.encode(`data: ${json}\n\n`))
      }
      send({ type: 'start' })
      try {
        const result = await generate(
          input,
          model,
          AbortSignal.any([signal, stopped.signal]),
          (text) => {
            send({ type: 'delta', text })
          },
        )
        send({ type: 'done', ...result })
      } catch (error) {
        const failure =
          error instanceof ModelError ? error : new ModelError('provider', '生成服务暂时不可用。')
        send({ type: 'error', code: failure.code, message: failure.message, usage: failure.usage })
      } finally {
        if (!stopped.signal.aborted) controller.close()
      }
    },
    cancel() {
      stopped.abort()
    },
  })
  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-store, no-transform',
      'X-Accel-Buffering': 'no',
    },
  })
}

// Limit the actual stream too, including requests without a Content-Length header.
async function readBody(request: Request) {
  if (!request.body || Number(request.headers.get('content-length')) > MAX_BYTES) return null
  const reader = request.body.getReader()
  let size = 0
  const decoder = new TextDecoder('utf-8', { fatal: true })
  let body = ''
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > MAX_BYTES) {
      await reader.cancel()
      return null
    }
    body += decoder.decode(value, { stream: true })
  }
  return requestSchema.parse(JSON.parse(body + decoder.decode()))
}

export async function handleGeneration(
  request: Request,
  schedule?: (input: GenerateRequest, model: string) => Promise<Response>,
) {
  let requestId = ''
  const fail = (status: number, code: string, message: string, retryAfter?: number) =>
    json({ ok: false, requestId, code, message, retryAfter }, status, retryAfter)

  const url = new URL(request.url)
  const host = request.headers.get('host') || url.host
  const protocol = process.env.VERCEL ? 'https:' : url.protocol
  const publicOrigin = process.env.MORI_PUBLIC_ORIGIN
  const sameOrigin =
    publicOrigin === undefined
      ? request.headers.get('origin') === `${protocol}//${host}`
      : matchesNodeOrigin(request, publicOrigin)
  if (!sameOrigin) {
    return fail(403, 'origin', '请从当前站点发起生成请求。')
  }
  if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    return fail(415, 'content_type', '仅支持 JSON 请求。')
  }

  let input
  try {
    input = await readBody(request)
    if (!input) return fail(413, 'too_large', '请求过大，请缩短需求或精简应用。')
    requestId = input.requestId
    if (input.base) validateArtifact(input.base)
    if (input.repair) validateArtifact(input.repair.failed)
  } catch {
    return fail(400, 'invalid_request', '请求格式不正确，请检查需求和项目代码。')
  }

  const config = configuration(request)
  if (!config.model) return fail(503, 'not_configured', config.reason!)
  try {
    const retryAfter = await reserve(request)
    if (retryAfter > 0) return fail(429, 'quota', '生成次数已达上限，请稍后再试。', retryAfter)
  } catch {
    return fail(503, 'quota_unavailable', '暂时无法检查生成额度，请稍后重试。')
  }

  if (schedule) return schedule(input, config.model)
  if (request.headers.get('accept')?.includes('text/event-stream')) {
    return streamResponse(input, config.model, request.signal)
  }
  try {
    const result = await generate(input, config.model, request.signal)
    return json({ ok: true, requestId, ...result })
  } catch (error) {
    if (error instanceof ModelError)
      return json(
        { ok: false, requestId, code: error.code, message: error.message, usage: error.usage },
        error.status,
      )
    return fail(502, 'provider', '生成服务暂时不可用。')
  }
}
