import { memo, type ReactNode } from 'react'
import type { ElementContent, RootContent } from 'hast'
import { createLowlight } from 'lowlight'
import ts from 'highlight.js/lib/languages/typescript'
import css from 'highlight.js/lib/languages/css'
import json from 'highlight.js/lib/languages/json'
import xml from 'highlight.js/lib/languages/xml'
import markdown from 'highlight.js/lib/languages/markdown'

const colors = createLowlight({ ts, css, json, xml, markdown })
const types: Record<string, string> = {
  tsx: 'ts',
  ts: 'ts',
  js: 'ts',
  css: 'css',
  json: 'json',
  html: 'xml',
  md: 'markdown',
}

// Only text and highlighting spans enter the DOM. Never inject generated markup.
function paint(node: RootContent | ElementContent, key: number): ReactNode {
  if (node.type === 'text') return node.value
  if (node.type !== 'element') return null
  const classes = node.properties.className
  return (
    <span className={Array.isArray(classes) ? classes.join(' ') : ''} key={key}>
      {node.children.map(paint)}
    </span>
  )
}

export const Highlight = memo(function Highlight({ path, text }: { path: string; text: string }) {
  const language = types[path.split('.').pop()!]
  if (!language || !text) return text || '此文件为空'
  try {
    return colors.highlight(language, text).children.map(paint)
  } catch {
    return text
  }
})
