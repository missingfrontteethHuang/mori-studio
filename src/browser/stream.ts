import { reactRoot } from '@/core/react-format'
import { parse } from 'partial-json'
import {
  tokenUsageSchema,
  validateArtifact,
  type Artifact,
  type GenerateRequest,
  type TokenUsage,
} from '@/core/contracts'

export type Draft = { file: string; content: string; count: number }
const GENERATE_TIMEOUT = 195_000
const MAX_DRAFT = 96 * 1024
const jobId = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i

function serviceError(message: unknown, fallback: string) {
  return new Error(typeof message === 'string' && message.trim() ? message : fallback)
}

export function readDraft(raw: string): Draft {
  const fallback = { file: '页面信息', content: '', count: raw.length }
  try {
    const obj = parse(raw)
    if (!obj || typeof obj !== 'object') return fallback
    for (const [key, file] of [
      ['js', obj.html === reactRoot ? 'src/App.tsx' : 'app.js'],
      ['css', obj.html === reactRoot ? 'src/App.css' : 'style.css'],
      ['html', 'index.html'],
      ['summary', '应用说明'],
      ['title', '应用名称'],
    ]) {
      const body = obj[key]
      if (typeof body === 'string' && body) return { file, content: body.slice(-280), count: raw.length }
    }
  } catch {
    /* Wait for the next chunk. Partial JSON is display-only. */
  }
  return fallback
}

function waitForPoll(signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    signal.throwIfAborted()
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', abort)
      resolve()
    }, 2000)
    function abort() {
      clearTimeout(timer)
      reject(signal.reason)
    }
    signal.addEventListener('abort', abort, { once: true })
  })
}

async function pollJob(
  job: string,
  requestId: string,
  signal: AbortSignal,
  onDraft: (draft: Draft) => void,
  reportUsage: (value: unknown) => void,
): Promise<Artifact> {
  const headers = { 'X-Mori-Job': job }
  let previous = ''
  try {
    for (;;) {
      await waitForPoll(signal)
      const response = await fetch('/api/generate', {
        method: 'GET',
        headers,
        cache: 'no-store',
        signal,
      })
      const event = await response.json().catch(() => null)
      signal.throwIfAborted()
      if (event?.requestId != null && event.requestId !== requestId)
        throw new Error('生成任务已变化，请重试。')
      if (!response.ok) {
        if (event?.requestId === requestId) reportUsage(event.usage)
        const missing = response.status === 404 || response.status === 410
        throw serviceError(
          event?.message,
          missing ? '生成任务已过期，请重新生成。' : '无法获取生成进度，请稍后重试。',
        )
      }
      if (response.status !== 200 || event?.requestId !== requestId)
        throw new Error('生成进度格式有误，请重试。')
      if (event.type === 'start') continue
      if (event.type === 'delta' && typeof event.text === 'string') {
        // Each poll returns the full snapshot. A slow generation may repeat the last one.
        if (event.text.length > MAX_DRAFT) throw new Error('生成结果过长，请精简需求。')
        if (event.text !== previous) onDraft(readDraft(event.text))
        previous = event.text
        continue
      }
      if (event.type === 'done' || event.type === 'error') reportUsage(event.usage)
      if (event.type === 'done') return validateArtifact(event.artifact)
      if (event.type === 'error') throw serviceError(event.message, '生成失败，请重试。')
      throw new Error('无法识别生成进度，请重试。')
    }
  } finally {
    if (signal.aborted) {
      // Cleanup must not inherit the canceled signal or delay the next request.
      void fetch('/api/generate', { method: 'DELETE', headers, keepalive: true }).catch(() => {})
    }
  }
}

export async function readStream(
  response: Response,
  requestId: string,
  onDraft: (draft: Draft) => void,
  onUsage?: (usage: TokenUsage) => void,
  signal?: AbortSignal,
): Promise<Artifact> {
  function reportUsage(value: unknown) {
    if (!onUsage || value == null) return
    const usage = tokenUsageSchema.safeParse(value)
    if (usage.success) onUsage(usage.data)
  }
  if (response.status === 202) {
    const result = await response.json().catch(() => null)
    if (typeof result?.job !== 'string' || !jobId.test(result.job))
      throw new Error('未收到有效的生成任务编号，请重试。')
    if (result.requestId !== requestId) throw new Error('生成任务已变化，请重试。')
    return pollJob(
      result.job,
      requestId,
      signal ?? AbortSignal.timeout(GENERATE_TIMEOUT),
      onDraft,
      reportUsage,
    )
  }
  if (!response.ok || !response.headers.get('content-type')?.includes('text/event-stream')) {
    const result = await response.json().catch(() => null)
    if (result?.requestId === requestId) reportUsage(result.usage)
    if (!response.ok || !result?.ok || result.requestId !== requestId)
      throw serviceError(result?.message, '服务暂时不可用，请稍后重试。')
    return validateArtifact(result.artifact)
  }
  if (!response.body) throw new Error('服务未返回数据。')
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let pending = '',
    raw = '',
    last = -Infinity
  try {
    for (;;) {
      const { done, value } = await reader.read()
      pending += decoder.decode(value, { stream: !done })
      const lines = pending.split(/\r?\n/)
      pending = done ? '' : lines.pop()!
      if (pending.length > 128 * 1024) throw new Error('生成数据过长，已停止接收。')
      for (const line of lines) {
        if (!line.startsWith('data:')) continue
        let event
        try {
          event = JSON.parse(line.slice(5))
        } catch {
          throw new Error('生成数据格式有误，请重试。')
        }
        if (event?.requestId !== requestId) throw new Error('生成任务已变化，请重试。')
        if (event.type === 'done' || event.type === 'error') reportUsage(event.usage)
        if (event.type === 'error') throw serviceError(event.message, '生成失败，请重试。')
        if (event.type === 'delta' && typeof event.text === 'string') {
          raw += event.text
          if (raw.length > MAX_DRAFT) throw new Error('生成结果过长，请精简需求。')
          if (performance.now() - last >= 75) {
            onDraft(readDraft(raw))
            last = performance.now()
          }
        }
        if (event.type === 'done') return validateArtifact(event.artifact)
      }
      if (done) throw new Error('生成连接中断，当前版本未改变。请重试。')
    }
  } finally {
    await reader.cancel().catch(() => {})
    reader.releaseLock()
  }
}

export async function cloud(
  input: GenerateRequest,
  signal: AbortSignal,
  onDraft: (draft: Draft) => void,
  onUsage?: (usage: TokenUsage) => void,
) {
  const timeout = AbortSignal.timeout(GENERATE_TIMEOUT)
  const combined = AbortSignal.any([timeout, signal])
  try {
    const response = await fetch('/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
      body: JSON.stringify(input),
      signal: combined,
    })
    return await readStream(response, input.requestId, onDraft, onUsage, combined)
  } catch (e) {
    if (timeout.aborted) throw new Error('生成服务响应超时，请稍后重试。')
    if (e instanceof TypeError) throw new Error('连接中断，请检查网络后重试。')
    throw e
  }
}
