import type { Mode } from '@/core/contracts'

export type PendingProject = { id: string; prompt: string; mode: Mode }
const key = 'mori:pending-project'

// Keep only the current tab's unsaved request. Never replay a model call on refresh.
export function storePending(project: PendingProject | null) {
  try {
    if (project) sessionStorage.setItem(key, JSON.stringify(project))
    else sessionStorage.removeItem(key)
  } catch {
    // The in-memory workspace still works when browser storage is disabled.
  }
}

export function readPending(id: string): PendingProject | null {
  if (!id) return null
  try {
    const saved = JSON.parse(sessionStorage.getItem(key) || 'null')
    if (
      saved?.id === id &&
      typeof saved.prompt === 'string' &&
      (saved.mode === 'cloud' || saved.mode === 'local')
    )
      return saved
  } catch {
    // Ignore unavailable or corrupt session data.
  }
  return null
}
