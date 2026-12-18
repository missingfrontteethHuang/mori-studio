import { type Artifact, validateArtifact } from '@/core/contracts'
import { isReactArtifact } from '@/core/react-format'
import { isElementTarget } from '@/core/target-edit'
import { z } from 'zod'

const editSchema = z.object({
  source: z.union([z.number().int().nonnegative(), z.string().regex(/^\d{1,6}:\d{1,6}$/)]),
  before: z.string().min(1).max(32768),
  value: z.string().min(1).max(1000),
  target: z.unknown(),
})
const stale = '这段文字与源码不一致，请重新选择静态文字。'

// Match the text-node ordinal recorded before the legacy template runs. Reading
// locations avoids normalizing attributes or editing identical labels elsewhere.
async function replaceHtml(html: string, slot: number, original: string, next: string) {
  const { parseFragment } = await import('parse5')
  const fragment = parseFragment(html, { sourceCodeLocationInfo: true })
  const queue = [...fragment.childNodes].reverse()
  while (queue.length) {
    const node = queue.pop()!
    if ('childNodes' in node) queue.push(...[...node.childNodes].reverse())
    if (!('value' in node) || node.nodeName !== '#text' || slot-- !== 0) continue
    const location = node.sourceCodeLocation
    if (
      !location ||
      node.value !== original ||
      /^(?:script|style|noscript|textarea|title|iframe|xmp|plaintext)$/i.test(
        node.parentNode?.nodeName || '',
      )
    )
      break
    const escaped = next.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    return html.slice(0, location.startOffset) + escaped + html.slice(location.endOffset)
  }
  throw new Error(stale)
}

export async function editInlineText(base: Artifact, input: unknown, locations: ReadonlySet<string>) {
  const parsed = editSchema.safeParse(input)
  if (!parsed.success || !parsed.data.value.trim() || parsed.data.value.includes('\0'))
    throw new Error('请输入 1 到 1000 个字符的文字。')
  const { source, before, value, target } = parsed.data
  if (!isElementTarget(target)) throw new Error(stale)
  if (value === before) return null
  let { html, js, css } = base
  if (isReactArtifact(base)) {
    // Trust only static JSX ranges identified by the host's compiler.
    if (typeof source !== 'string' || !locations.has(source)) throw new Error(stale)
    const [start, end] = source.split(':').map(Number)
    if (end <= start || end > js.length) throw new Error(stale)
    const literal = JSON.stringify(value).replaceAll('<', '\\u003c')
    js = js.slice(0, start) + '{' + literal + '}' + js.slice(end)
  } else {
    if (typeof source !== 'number') throw new Error(stale)
    html = await replaceHtml(html, source, before, value)
  }
  const rule = '\n' + target.selector + ' { white-space: pre-line; }'
  if (value.includes('\n') && !css.includes(rule)) {
    const marker = '\n/* Mori · 选区样式 */\n'
    css = css.includes(marker) ? css.replace(marker, rule + marker) : css + rule
  }
  return validateArtifact({ ...base, html, js, css, summary: '已更新选中的静态文字。' })
}
