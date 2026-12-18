import { describe, expect, it } from 'vitest'
import type { Artifact } from '@/core/contracts'
import { changeRecords } from '@/browser/records'

const fields: Artifact['fields'] = [
  { key: 'name', type: 'string', unit: '' },
  { key: 'amount', type: 'number', unit: '分' },
  { key: 'done', type: 'boolean', unit: '' },
]
const values = { name: '咖啡', amount: 1800, done: false }
const rows = [{ id: 'one', ...values }]

describe('preview records', () => {
  it('assigns IDs and returns new snapshots for partial updates and removals', () => {
    const added = changeRecords(fields, [], { op: 'add', values })
    const id = added[0].id
    expect(id).toBeTruthy()
    const updated = changeRecords(fields, added, { op: 'update', id, values: { done: true } })
    expect(added).toEqual([{ id, ...values }])
    expect(updated).toEqual([{ id, ...values, done: true }])
    expect(changeRecords(fields, updated, { op: 'remove', id })).toEqual([])
  })

  it('requires all declared fields on add and a real patch on update', () => {
    expect(() => changeRecords(fields, [], { op: 'add', values: { name: '咖啡' } })).toThrow()
    expect(() => changeRecords(fields, rows, { op: 'update', id: 'one', values: {} })).toThrow()
    expect(() => changeRecords([], [], { op: 'add', values: {} })).toThrow()
  })

  it('refuses unknown operations and rows belonging to other projects', () => {
    for (const op of ['remove', 'update', 'replace']) {
      expect(() => changeRecords(fields, rows, { op, id: 'other', values })).toThrow()
    }
  })

  it('refuses undeclared fields, invalid primitives, non-finite numbers, and fractional cents', () => {
    for (const patch of [
      { id: 'new' },
      { extra: true },
      { name: null },
      { done: 'true' },
      { name: ['a'] },
      { amount: NaN },
      { amount: Infinity },
      { amount: 0.5 },
      { amount: Number.MAX_SAFE_INTEGER + 1 },
    ]) {
      expect(() => changeRecords(fields, rows, { op: 'update', id: 'one', values: patch })).toThrow()
    }
  })

  it('applies the size limit in UTF-8 bytes to the whole snapshot', () => {
    const large = { ...values, name: '中'.repeat(46_000) }
    const added = changeRecords(fields, [], { op: 'add', values: large })
    expect(() => changeRecords(fields, added, { op: 'add', values: large })).toThrow('256 KiB')
  })
})
