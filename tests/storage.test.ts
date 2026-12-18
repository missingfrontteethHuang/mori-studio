import 'fake-indexeddb/auto'
import { it, expect } from 'vitest'
import { activeVersion, compatible, type Project } from '@/core/contracts'
import { generateLocal } from '@/core/local'
import { projects, saveProject, removeProject } from '@/browser/projects'
import { changeRecords } from '@/browser/records'

function ledger(): Project {
  const artifact = generateLocal('日常记账本', null)
  return {
    id: crypto.randomUUID(),
    active: 'v1',
    updated: 0,
    revised: 0,
    records: [],
    versions: [
      { id: 'v1', created: 1, mode: 'local', prompt: '记账', engine: 'local', artifact, parent: null },
    ],
  }
}
it('保存新版本、恢复旧版和读取存储均保留已提交记录', async () => {
  let p = await saveProject(ledger())
  const v1 = activeVersion(p)
  for (const [name, amountCents] of [
    ['咖啡', 1800],
    ['地铁', 600],
  ] as const) {
    const records = changeRecords(v1.artifact.fields, p.records, {
      op: 'add',
      values: { name, amountCents, category: '其他', note: '' },
    })
    p = await saveProject({ ...p, records })
  }
  const v2 = {
    ...v1,
    id: 'v2',
    parent: 'v1',
    prompt: '加总额',
    artifact: generateLocal('加总额', v1.artifact),
  }
  expect(compatible(v1.artifact.fields, v2.artifact.fields)).toBe(true)
  expect(compatible(v1.artifact.fields, generateLocal('旅行清单', null).fields)).toBe(false)
  p = await saveProject({ ...p, active: v2.id, versions: [v1, v2] })
  const loaded = (await projects()).find((item) => item.id === p.id)!
  expect(activeVersion(loaded)).toEqual(v2)
  expect(loaded.records.reduce((sum, r) => sum + Number(r.amountCents), 0)).toBe(2400)
  const restored = await saveProject({ ...loaded, active: 'v1' })
  expect(restored.records).toEqual(p.records)
  expect(restored.versions).toHaveLength(2)
  expect(activeVersion(restored)).toEqual(v1)
})
it('两个标签页并发写入时只有一个事务能使用同一个修订号', async () => {
  const p = await saveProject(ledger())
  const result = await Promise.allSettled([saveProject(p), saveProject(p)])
  expect(result.filter((r) => r.status === 'fulfilled')).toHaveLength(1)
  expect(result.filter((r) => r.status === 'rejected')).toHaveLength(1)
})
it('已删除项目不能被旧标签页静默创建', async () => {
  const p = await saveProject(ledger())
  await removeProject(p)
  await expect(saveProject(p)).rejects.toThrow(/刷新/)
  expect((await projects()).some((x) => x.id === p.id)).toBe(false)
})
it('另一个标签页提交后，从旧列表发起的删除不会移除新记录', async () => {
  const old = await saveProject(ledger())
  const latest = await saveProject({
    ...old,
    records: [{ id: 'a', name: '咖啡', amountCents: 1800, category: '餐饮', note: '' }],
  })
  await expect(removeProject(old)).rejects.toThrow(/刷新/)
  expect((await projects()).find((project) => project.id === old.id)).toEqual(latest)
})
