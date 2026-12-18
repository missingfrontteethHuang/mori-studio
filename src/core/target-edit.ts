import type { Artifact, ElementTarget } from '@/core/contracts'

const hint =
  '请选中预览里的一个元素，再试试“背景改成蓝色，白字，字号 20px，加粗，圆角 16px”或“加 2px 紫色边框”。'
const path =
  /^(?:#[A-Za-z_][A-Za-z0-9_-]{0,63}|body)(?: > [a-z][a-z0-9-]{0,31}:nth-of-type\([1-9]\d{0,5}\))*$/

function validPath(selector: string) {
  return selector !== 'body' && selector.length <= 320 && path.test(selector)
}

export function isElementTarget(value: unknown): value is ElementTarget {
  if (!value || typeof value !== 'object') return false
  const { selector, tag } = value as ElementTarget
  return (
    typeof selector === 'string' &&
    validPath(selector) &&
    typeof tag === 'string' &&
    /^[a-z][a-z0-9-]{0,31}$/.test(tag) &&
    (!selector.includes(' > ') ||
      selector
        .split(' > ')
        .at(-1)!
        .startsWith(tag + ':'))
  )
}

const palette: Record<string, string> = {
  红: '#d63a34',
  橙: '#ff702d',
  黄: '#f3c443',
  绿: '#13815d',
  蓝: '#3768e5',
  紫: '#7c51d8',
  粉: '#e06198',
  青: '#047f88',
  黑: '#000000',
  白: '#ffffff',
  灰: '#64748b',
  棕: '#924f35',
  深蓝: '#193878',
  浅蓝: '#dbeafe',
  浅灰: '#e5e7eb',
  深灰: '#374151',
  浅绿: '#dcfce7',
  浅紫: '#ede9fe',
  透明: 'transparent',
}
const english: Record<string, string> = {
  red: '红',
  orange: '橙',
  yellow: '黄',
  green: '绿',
  blue: '蓝',
  purple: '紫',
  pink: '粉',
  teal: '青',
  black: '黑',
  white: '白',
  gray: '灰',
  grey: '灰',
  brown: '棕',
  navy: '深蓝',
  transparent: '透明',
}
const colorToken =
  /#(?:[a-f\d]{6}|[a-f\d]{3})(?![\da-z])|深蓝|浅蓝|浅灰|深灰|浅绿|浅紫|透明|[红橙黄绿蓝紫粉青黑白灰棕]|\b(?:red|orange|yellow|green|blue|purple|pink|teal|black|white|gr[ae]y|brown|navy|transparent)\b/g
const labels: Record<string, string> = {
  background: '背景色',
  color: '文字颜色',
  'font-size': '字号',
  'font-weight': '字重',
  border: '边框',
  'border-radius': '圆角',
}
type Style = Record<string, string>

function parseEdits(tag: string, prompt: string, previous: Style) {
  const edits: Style = {}
  const text = prompt
    .toLowerCase()
    .replace(/border[ -]?radius/g, '圆角')
    .replace(/font[ -]?size/g, '字号')
  for (const part of text.split(/[,，。；;、\n]|\b(?:and|with|on)\b|并且|同时/)) {
    let borderColor = ''
    let start = 0
    for (const match of part.matchAll(colorToken)) {
      const token = match[0]
      const color = palette[english[token] || token] || token
      const before = part.slice(start, match.index)
      start = match.index + token.length
      const prefix = before
        .match(/背景|底色|文字|字体|文本|字色|字改|边框|描边|background|text|font|border/g)
        ?.at(-1)
      const suffix = part
        .slice(start)
        .match(/^色?\s*(背景|底|文字|字体|字|文本|边框|描边|background|text|font|border)/)
      if (!prefix && suffix) start += suffix[0].length
      const attr = prefix || suffix?.[1]
      if (attr && /边框|描边|border/.test(attr)) borderColor = color
      else if (
        attr ? /字|文本|text|font/.test(attr) : /^(h[1-6]|p|span|strong|small|label|a|b|em)$/.test(tag)
      )
        edits.color = color
      else edits.background = color
    }
    if (/边框|描边|border/.test(part)) {
      const width = Number(part.match(/(-?\d+)\s*(?:px|像素)/)?.[1] ?? '1')
      if (width < 0 || width > 20) throw new Error('边框宽度请使用 0 到 20px。')
      edits.border = /取消|去掉|去除|删除|不要|无边框|none|remove|no border/.test(part)
        ? 'none'
        : width +
          'px ' +
          (/虚线|dashed/.test(part) ? 'dashed' : 'solid') +
          ' ' +
          (borderColor || 'currentColor')
    }
    if (/圆角|圆润|胶囊|直角|\bround|\bpill\b/.test(part)) {
      const size =
        part.match(/(?:圆角|rounded|round)[^\d-]{0,8}(-?\d+)/)?.[1] ??
        part.match(/(-?\d+)\s*(?:px|像素)?\s*(?:的)?(?:圆角|round)/)?.[1]
      const radius = /取消|去掉|去除|不要|直角|no round/.test(part)
        ? 0
        : Number(size ?? (/胶囊|pill/.test(part) ? 999 : 16))
      if (radius < 0 || radius > 999) throw new Error('圆角请使用 0 到 999px。')
      edits['border-radius'] = radius + 'px'
    }
    const size =
      part.match(
        /(?:字号|字体|文字|文本|font|text)(?:大小|改成|改为|变成|设为|调整为|设置为|调到|为|到|to|of|is|[:：\s])*(-?\d+)/,
      )?.[1] ?? part.match(/(-?\d+)\s*(?:px|像素|号)\s*(?:的)?(?:字体|文字|字|font|text)/)?.[1]
    const larger = /大一?点|放大|增大|加大|变大|更大|larger|bigger|increase/.test(part)
    const smaller = /小一?点|缩小|减小|变小|更小|smaller|decrease/.test(part)
    if (size || ((larger || smaller) && !/圆角|边框|border/.test(part))) {
      const oldSize = parseInt(previous['font-size']) || (tag === 'h1' ? 30 : 16)
      const px = size ? Number(size) : oldSize + (larger ? 4 : -2)
      if (px < 8 || px > 128) throw new Error('字号请使用 8 到 128px。')
      edits['font-size'] = px + 'px'
    }
    if (/加粗|粗体|粗一?点|bold/.test(part)) {
      edits['font-weight'] = /取消|不要|去掉|去除|不加粗|unbold|not bold|remove bold/.test(part)
        ? '400'
        : '700'
    }
  }
  return edits
}

// Keep one human-readable rule per selection. Never carry unrelated CSS from the previous version.
const marker = '\n/* Mori · 选区样式 */\n'
function readRules(css: string) {
  const rules = new Map<string, Style>()
  const block = css.split(marker)[1] || ''
  for (const line of block.split('\n')) {
    const match = /^([^{}]+) \{ (.+) \}$/.exec(line)
    if (!match || !validPath(match[1])) continue
    const style: Style = {}
    for (const declaration of match[2].split('; ')) {
      const pair = /^([a-z-]+): ([#a-zA-Z0-9 ]+) !important;?$/.exec(declaration)
      if (pair && Object.hasOwn(labels, pair[1])) style[pair[1]] = pair[2]
    }
    if (Object.keys(style).length) rules.set(match[1], style)
  }
  return rules
}

function writeRules(css: string, rules: Map<string, Style>) {
  const lines = Array.from(rules, ([key, style]) => {
    const declarations = Object.entries(style).map(
      ([name, value]) => name + ': ' + value + ' !important;',
    )
    return key + ' { ' + declarations.join(' ') + ' }'
  })
  return css.split(marker)[0] + marker + lines.join('\n')
}

export function editTarget(base: Artifact, target: ElementTarget, prompt: string): Artifact {
  if (!isElementTarget(target)) throw new Error(hint)
  const rules = readRules(base.css)
  const previous = rules.get(target.selector) || {}
  const edits = parseEdits(target.tag, prompt, previous)
  const changed = Object.keys(edits).filter((key) => previous[key] !== edits[key])
  if (!changed.length) throw new Error('没有可应用的改动。' + hint)
  rules.set(target.selector, { ...previous, ...edits })
  return {
    ...base,
    css: writeRules(base.css, rules),
    summary:
      '已更新所选 ' + target.tag + ' 元素的' + changed.map((key) => labels[key]).join('、') + '。',
  }
}

export function carryEdits(base: Artifact, next: Artifact): Artifact {
  const rules = readRules(base.css)
  return rules.size ? { ...next, css: writeRules(next.css, rules) } : next
}
