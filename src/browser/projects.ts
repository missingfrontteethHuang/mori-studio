import { openDB, type DBSchema } from 'idb'
import type { Project } from '@/core/contracts'

interface StudioDB extends DBSchema {
  projects: { key: string; value: Project }
}
function open() {
  return openDB<StudioDB>('mori-studio', 1, {
    upgrade(db) {
      db.createObjectStore('projects', { keyPath: 'id' })
    },
  })
}
let database: ReturnType<typeof open> | undefined
const connect = () => (database ??= open())
export async function projects() {
  return (await (await connect()).getAll('projects')).sort((a, b) => b.updated - a.updated)
}
async function writableProject(project: Pick<Project, 'id' | 'revised'>) {
  const db = await connect()
  const tx = db.transaction('projects', 'readwrite')
  const current = await tx.store.get(project.id)
  if ((current?.revised ?? 0) !== project.revised) {
    await tx.done
    throw new Error('另一个标签页已更新此项目，请刷新后继续。')
  }
  return tx
}
export async function saveProject(project: Project) {
  const tx = await writableProject(project)
  const value = { ...project, revised: project.revised + 1, updated: Date.now() }
  await tx.store.put(value)
  await tx.done
  return value
}
export async function removeProject(project: Pick<Project, 'id' | 'revised'>) {
  const tx = await writableProject(project)
  await tx.store.delete(project.id)
  await tx.done
}
