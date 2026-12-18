import type { Artifact, Row } from '@/core/contracts'

type Fields = Artifact['fields']
const MAX_BYTES = 256 * 1024

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && Object.getPrototypeOf(value) === Object.prototype
}

function checkedValues(fields: Fields, input: unknown, partial: boolean) {
  if (!isObject(input)) throw new Error('记录格式无效。')
  const entries = Object.entries(input)
  if (!entries.length || (!partial && entries.length !== fields.length)) {
    throw new Error('记录的字段不完整。')
  }
  const values: Record<string, string | number | boolean> = {}
  for (const [key, value] of entries) {
    const field = fields.find((item) => item.key === key)
    if (!field || field.type !== typeof value || key === 'id' || key === '__proto__') {
      throw new Error('记录与当前版本的数据格式不一致。')
    }
    if (typeof value === 'number') {
      if (!Number.isFinite(value)) throw new Error('请输入有限的数字。')
      if (field.unit === '分' && !Number.isSafeInteger(value))
        throw new Error('以分计的金额必须是安全整数。')
    }
    values[key] = value as string | number | boolean
  }
  return values
}

// The caller owns the project, validated schema and old rows. Only the operation crosses the port.
export function changeRecords(fields: Fields, rows: Row[], change: unknown): Row[] {
  if (!fields.length) throw new Error('当前应用没有声明记录字段。')
  if (!isObject(change)) throw new Error('无效的记录操作。')
  const { op, id, values } = change
  let next: Row[]
  if (op === 'add') {
    const row = checkedValues(fields, values, false)
    next = [...rows, { ...row, id: crypto.randomUUID() }]
  } else if (op === 'update' || op === 'remove') {
    const index = rows.findIndex((row) => row.id === id)
    if (index === -1) throw new Error('当前项目中没有这条记录，请刷新后重试。')
    if (op === 'remove') return rows.filter((_, i) => i !== index)
    next = rows.slice()
    next[index] = { ...rows[index], ...checkedValues(fields, values, true) }
  } else {
    throw new Error('无效的记录操作。')
  }
  if (new TextEncoder().encode(JSON.stringify(next)).byteLength > MAX_BYTES) {
    throw new Error('记录超过 256 KiB，请缩短内容或移除旧记录。')
  }
  return next
}
