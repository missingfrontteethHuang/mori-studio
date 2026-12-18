import { runInNewContext, Script } from 'node:vm'
import { describe, expect, it } from 'vitest'
import { compatible, validateArtifact } from '@/core/contracts'
import { splitApp } from '@/core/split'

const first = splitApp('做一个多人旅行 AA 记账本，添加同伴、选择垫付人并平均分摊', null)
const second = splitApp('显示结算建议，列出谁该转给谁', first)

type Entry = {
  type: string
  amountCents?: number
  id?: string
  name?: string
  payer?: string
  receiver?: string
}
type Person = { id: string; share: number; paid: number; balance: number }
type Move = { from: Person; to: Person; amountCents: number }

// Evaluate only the fixed, generated arithmetic functions without browser dependencies.
const { parseAmount, summarize, suggest } = runInNewContext(
  second.js.split('const byId =')[0] + '\n({parseAmount, summarize, suggest})',
) as {
  parseAmount: (value: string) => number
  summarize: (rows: Entry[]) => { total: number; members: Person[] }
  suggest: (members: Person[]) => Move[]
}
const group = ['小林', '小齐', '小雨'].map((id) => ({ type: 'member', name: id, id }))
const dinner = { type: 'expense', amountCents: 10000, payer: '小林' }
const mark = ({ from, to, amountCents }: Move) => ({
  type: 'transfer',
  payer: from.id,
  receiver: to.id,
  amountCents,
})

describe('旅行 AA 账本', () => {
  it('启用、关闭结算建议或换主题均保持版本和字段独立', () => {
    const themed = splitApp('标题改为杭州周末，主题色改成 #036', second)
    const hidden = splitApp('关闭结算建议', themed)
    expect(first.html).toContain('data-kind="split"')
    expect(first.html).not.toContain('结算建议')
    expect(second.html).toContain('结算建议')
    expect(splitApp('显示谁转给谁', first).html).toContain('结算建议')
    expect(splitApp('做一个旅行 AA 账本，记录项目名称和金额', null).title).toBe(first.title)
    expect(themed.html).toContain('结算建议')
    expect(hidden.html).not.toContain('结算建议')
    expect(hidden.title).toBe('杭州周末')
    expect(hidden.css).toContain('#003366')
    expect(splitApp('改成蓝色', first).html).not.toContain('结算建议')
    for (const artifact of [first, second, themed, hidden]) {
      expect(validateArtifact(artifact)).toEqual(artifact)
      expect(compatible(first.fields, artifact.fields)).toBe(true)
      expect(() => new Script(artifact.js)).not.toThrow()
      expect(artifact.html).not.toMatch(/<script|<style|\son\w+=/i)
      expect(artifact.js).not.toMatch(/innerHTML|localStorage|sessionStorage|fetch\(/)
    }
  })

  it('标题只作为文本，无法处理的修改会提示', () => {
    const app = splitApp('标题改为「<b>蓝色&结算</b>」', first)
    expect(app.html).toContain('&lt;b&gt;蓝色&amp;结算&lt;/b&gt;')
    expect(app.css).toBe(first.css)
    expect(app.js).toBe(first.js)
    expect(() => splitApp('增加音乐播放器', first)).toThrow(/结算建议/)
    expect(() => splitApp('加上自动转账', first)).toThrow(/手动/)
  })

  it('金额以分为单位，拒绝非正金额和多余小数', () => {
    expect(parseAmount('0.01')).toBe(1)
    expect(parseAmount('12.3')).toBe(1230)
    expect(parseAmount('99999999.99')).toBe(9999999999)
    for (const value of ['0', '-1', '1.005', '1e4', '123456789', '']) expect(parseAmount(value)).toBe(0)
  })

  it('按加入顺序分摊余分，标记和撤销结清不改变实际支出', () => {
    const ledger = [...group, dinner]
    const { members } = summarize(ledger)
    expect(members.map((person) => person.share)).toEqual([3334, 3333, 3333])
    const payments = suggest(members).map(mark)
    expect(payments).toEqual([
      { type: 'transfer', payer: '小齐', receiver: '小林', amountCents: 3333 },
      { type: 'transfer', payer: '小雨', receiver: '小林', amountCents: 3333 },
    ])
    const settled = summarize([...ledger, ...payments])
    expect(settled.total).toBe(10000)
    expect(settled.members.map((person) => person.balance)).toEqual([0, 0, 0])
    expect(suggest(settled.members)).toEqual([])
    const undo = summarize([...ledger, payments[0]])
    expect(suggest(undo.members).map(mark)).toEqual([payments[1]])
  })

  it('多笔垫付和人数变化时总分摊等于总费用，建议可结清所有余额', () => {
    for (let count = 1; count <= 15; count++) {
      const people = Array.from({ length: count }, (_, index) => ({ type: 'member', id: String(index) }))
      for (const cents of [1, 7, 80, 198, 19283, 9999999999]) {
        const rows = [
          ...people,
          { type: 'expense', amountCents: cents, payer: '0' },
          { type: 'expense', amountCents: Math.floor(cents / 2) + 1, payer: String(count - 1) },
        ]
        const { members, total } = summarize(rows)
        expect(members.reduce((sum, m) => sum + m.share, 0)).toBe(total)
        expect(members.reduce((sum, m) => sum + m.balance, 0)).toBe(0)
        const moves = suggest(members)
        expect(moves.length).toBeLessThan(count)
        expect(summarize([...rows, ...moves.map(mark)]).members.every((m) => m.balance === 0)).toBe(true)
      }
    }
    expect(summarize([]).members).toEqual([])
    expect(suggest([])).toEqual([])
  })
})
