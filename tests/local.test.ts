import { Script } from 'node:vm'
import { describe, expect, it } from 'vitest'
import { compatible, validateArtifact } from '../src/core/contracts'
import { generateLocal } from '../src/core/local'

describe('本地规则生成器', () => {
  it.each([
    '记账本，带总支出、备注和分类筛选',
    '旅行清单',
    '待办清单',
    '习惯打卡，支持筛选',
    '25 分钟专注计时器',
  ])('%s 可通过宿主校验，无外部依赖，脚本语法正确', (prompt) => {
    const app = generateLocal(prompt, null)
    expect(validateArtifact(app)).toEqual(app)
    expect(app.html).not.toMatch(/<(script|style|a|link|iframe)\b|\son\w+\s*=/i)
    expect(app.js).not.toMatch(/innerHTML|localStorage|sessionStorage|fetch\(|https?:|location\./)
    expect(app.css).not.toMatch(/url\(|@import/)
    // Compile only. UI interactions run separately in the sandbox.
    expect(() => new Script(app.js)).not.toThrow()
  })

  it('同一账本的增量修改保持字段兼容，旧版分支沿用自己的功能', () => {
    const first = generateLocal('中文记账本，输入项目名称和金额，支持删除', null)
    const second = generateLocal('保留已有数据，顶部增加总支出，用大号数字显示', first)
    const third = generateLocal('增加备注和分类筛选，主色改为 #036', second)
    const fourth = generateLocal('切换深色模式，标题改成小明的账本', third)
    expect(first.title).toBe('随手记账本')
    expect(first.fields).toContainEqual({ key: 'amountCents', type: 'number', unit: '分' })
    expect(first.html).not.toContain('总支出')
    expect(second.html).toContain('总支出')
    expect(compatible(first.fields, fourth.fields)).toBe(true)
    expect(fourth.title).toBe('小明的账本')
    expect(fourth.css).toContain('#003366')
    expect(fourth.css).toContain('color-scheme:dark')
    expect(fourth.html).toContain('分类筛选')
    expect(fourth.html).toContain('总支出')
    expect(generateLocal('取消总支出', fourth).html).not.toContain('总支出')
    expect(generateLocal('切换深色模式', first).html).not.toContain('分类筛选')
  })

  it('命名和未完成筛选沿用旅行清单的原有字段', () => {
    const first = generateLocal('做一个叫「周末出发」的旅行清单', null)
    expect(first.title).toBe('周末出发')
    expect(first.html).not.toContain('未完成')
    const second = generateLocal('加一个只看未完成的筛选', first)
    expect(second.html).toContain('未完成')
    expect(second.fields).toEqual(first.fields)
    expect(second.fields).toContainEqual({ key: 'done', type: 'boolean', unit: '' })
  })

  it('标题中的标记只作为文本，不影响脚本或配色', () => {
    const first = generateLocal('每日打卡', null)
    const next = generateLocal('标题改为「<b>蓝色&红色</b>」', first)
    expect(next.html).toContain('&lt;b&gt;蓝色&amp;红色&lt;/b&gt;')
    expect(next.js).toBe(first.js)
    expect(next.css).toBe(first.css)
  })

  it('计时器支持调整时长，不接受无效分钟数', () => {
    const app = generateLocal('番茄钟', null)
    expect(app.summary).toContain('25 分钟')
    expect(generateLocal('改成 15 分钟', app).summary).toContain('15 分钟')
    expect(() => generateLocal('改成 0 分钟', app)).toThrow(/分钟/)
  })

  it('明确拒绝不支持的需求和无法继续修改的版本', () => {
    const app = generateLocal('习惯打卡', null)
    expect(() => generateLocal('做一个天气预报', null)).toThrow(/本地模式/)
    expect(() => generateLocal('添加音乐播放器', app)).toThrow(/没有产生可用的改动/)
    expect(() => generateLocal('改成深色', { ...app, html: '<main>其他来源</main>' })).toThrow(
      /本地生成/,
    )
  })
})
