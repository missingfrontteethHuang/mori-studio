import { describe, expect, it } from 'vitest'
import { editInlineText } from '@/browser/inline-edit'
import { transformApp } from '@/browser/compile-react'
import type { Artifact } from '@/core/contracts'

const target = { tag: 'h1', selector: '#title' }
const legacy: Artifact = {
  title: '试验',
  summary: '',
  fields: [],
  html: '<h1>甲 &amp; 乙</h1><h1 id="title">甲 &amp; 乙</h1>',
  js: '',
  css: 'h1{ color:red }',
}
const app = {
  ...legacy,
  html: '<div id="root" data-mori-react="1"></div>',
  js: 'export default function App(){return <main><h1>甲</h1><h1 id="title">甲</h1></main>}',
}
const start = app.js.lastIndexOf('甲')
const offset = start + ':' + (start + 1)
const sourceMap = new Set([offset])
const change = { target, source: 1, before: '甲 & 乙', value: '🌿 <b>文案 & </b>' }

describe('在预览中修改静态文字', () => {
  it('仅修改 HTML 中选中的同名节点，保留实体，转义新内容', async () => {
    const edited = await editInlineText(legacy, change, sourceMap)
    expect(edited?.html).toBe(
      '<h1>甲 &amp; 乙</h1><h1 id="title">🌿 &lt;b&gt;文案 &amp; &lt;/b&gt;</h1>',
    )
    expect(edited?.css).toBe(legacy.css)
  })
  it('保留图标、空白和原有属性写法，换行显示为多行', async () => {
    const html = "   <button disabled id='btn'><svg></svg>保存</button>"
    const edited = await editInlineText(
      { ...legacy, html },
      { source: 1, before: '保存', value: '确认\n保存', target: { tag: 'button', selector: '#btn' } },
      sourceMap,
    )
    expect(edited?.html).toBe(html.replace('保存', '确认\n保存'))
    expect(edited?.css).toContain('#btn { white-space: pre-line; }')
  })
  it('拒绝无法定位的文本、动态数据、空白和过长文案', async () => {
    for (const patch of [
      { source: 2 },
      { source: -1 },
      { source: offset },
      { before: '记录内容' },
      { value: '  ' },
      { value: '甲'.repeat(1001) },
      { target: { tag: 'h1', selector: '#x{}' } },
    ]) {
      await expect(editInlineText(legacy, { ...change, ...patch }, sourceMap)).rejects.toThrow()
    }
    expect(await editInlineText(legacy, { ...change, value: change.before }, sourceMap)).toBeNull()
  })
  it('将 JSX 文本写为字符串常量，特殊字符不会变成表达式或元素', async () => {
    const value = '新文案"}{a()}<b>\\字'
    const initial = new Set<string>()
    await transformApp(app.js, initial)
    const next = await editInlineText(app, { ...change, source: offset, before: '甲', value }, initial)
    expect(next?.js).toBe(
      app.js.slice(0, start) +
        '{' +
        JSON.stringify(value).replace('<', '\\u003c') +
        '}' +
        app.js.slice(start + 1),
    )
    const range = start + ':' + next!.js.indexOf('</h1>', start)
    const recompiled = new Set<string>()
    await transformApp(next!.js, recompiled)
    const again = await editInlineText(
      next!,
      { ...change, source: range, before: value, value: '二次修改' },
      recompiled,
    )
    expect(again?.js).toContain('<h1>甲</h1><h1 id="title">{"二次修改"}</h1>')
  })
  it('仅接受编译器标记的 JSX 字符范围', async () => {
    for (const source of [0, '0:5', '1:2', '-1:0', '0:999999']) {
      await expect(editInlineText(app, { ...change, source }, sourceMap)).rejects.toThrow()
    }
  })
})
