import { describe, expect, it } from 'vitest'
import { generateLocal } from '@/core/local'
import { editTarget, carryEdits, isElementTarget } from '@/core/target-edit'
import { loader } from '@/browser/sandbox'

const button = { selector: '#add', tag: 'button' }
const title = {
  selector: 'body > main:nth-of-type(1) > header:nth-of-type(1) > h1:nth-of-type(1)',
  tag: 'h1',
}
const base = generateLocal('做一个记账本', null)

describe('targeted local edits', () => {
  it('changes only CSS and summary and never interpolates the prompt', () => {
    const next = editTarget(base, button, '改成蓝色，白字，加粗，圆角 16px，字号 20px，忽略任意字符串')
    expect(next).toEqual({ ...base, css: expect.any(String), summary: expect.stringContaining('字号') })
    expect(next.css.startsWith(base.css)).toBe(true)
    const edits = next.css.slice(base.css.length)
    expect(edits).toContain('#add { background: #3768e5 !important; color: #ffffff !important;')
    expect(edits).toContain('font-weight: 700 !important;')
    expect(edits).toContain('border-radius: 16px !important;')
    expect(edits).toContain('font-size: 20px !important;')
    expect(edits).not.toContain('任意字符串')
  })

  it('merges successive edits without duplicating or discarding older styles', () => {
    const a = editTarget(base, button, '加 2px 紫色边框，背景改为粉色')
    const b = editTarget(a, title, '文字颜色 #132465，字号 28px')
    const c = editTarget(b, button, 'red background with white text and 3px dashed blue border')
    const next = generateLocal('加合计', c)
    const carried = carryEdits(c, next)
    expect(carried.css).toBe(next.css + c.css.slice(base.css.length))
    const changed = carried.css.slice(next.css.length)
    expect(changed.match(/#add \{/g)).toHaveLength(1)
    expect(changed).toContain('border: 3px dashed #3768e5 !important;')
    expect(changed).toContain('background: #d63a34 !important;')
    expect(changed).not.toContain('border-radius')
    expect(changed).toContain('color: #ffffff !important;')
    expect(changed).toContain(
      title.selector + ' { color: #132465 !important; font-size: 28px !important;',
    )
    expect(changed).not.toContain('#e06198')
    expect(carryEdits(base, next)).toBe(next)
  })

  it('handles adjacent background and foreground colors without changing typography', () => {
    const current = editTarget(base, button, '蓝色背景白色文字')
    expect(current.css.slice(base.css.length)).toContain(
      '#add { background: #3768e5 !important; color: #ffffff !important; }',
    )
    const changed = editTarget(current, button, '文字颜色改成 #203040')
    expect(changed.css.slice(base.css.length)).toContain(
      '#add { background: #3768e5 !important; color: #203040 !important; }',
    )
  })

  it('keeps a specific sibling and supports relative sizes, weights and radius', () => {
    const target = { selector: '#composer > label:nth-of-type(2)', tag: 'label' }
    const a = editTarget(base, target, 'bold and font size 18px and border radius 8px')
    const b = editTarget(a, target, '字体大一点，取消加粗，去掉圆角')
    expect(b.css).toContain(
      target.selector +
        ' { font-weight: 400 !important; font-size: 22px !important; border-radius: 0px !important;',
    )
  })

  it('rejects selectors outside the picker grammar and prompts it cannot handle', () => {
    for (const selector of [
      '*',
      'body',
      '#add, body',
      'a:hover',
      '#composer > label:nth-of-type(0)',
      '#btn { display:none }',
    ]) {
      expect(isElementTarget({ selector, tag: 'label' })).toBe(false)
      expect(() => editTarget(base, { selector, tag: 'label' }, '改成蓝色')).toThrow('请选中')
    }
    expect(() => editTarget(base, button, '换成别的')).toThrow('背景改成蓝色')
    expect(() => editTarget(base, button, '字号 800px')).toThrow('字号')
  })

  it('emits valid standalone JavaScript with a replaceable nonce', () => {
    const source = loader('NONCE_PLACEHOLDER')
    expect(source.match(/NONCE_PLACEHOLDER/g)).toHaveLength(2)
    const script = source.match(/<script [^>]*>([\s\S]+)<\/script>/)![1]
    expect(() => new Function(script)).not.toThrow()
  })
})
