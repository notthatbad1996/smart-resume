import * as db from "@/db"
import { useResumeStore } from "@/store/resume-store"

const PERSIST_DEBOUNCE_MS = 1000

interface PersistEntry {
  timer: ReturnType<typeof setTimeout>
  resolvers: Array<() => void>
  rejecters: Array<(e: Error) => void>
}

const persistQueue = new Map<string, PersistEntry>()

export function schedulePersist(resumeId: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = persistQueue.get(resumeId)
    if (existing) {
      clearTimeout(existing.timer)
      existing.resolvers.push(resolve)
      existing.rejecters.push(reject)
    } else {
      persistQueue.set(resumeId, {
        timer: setTimeout(() => doPersist(resumeId), PERSIST_DEBOUNCE_MS),
        resolvers: [resolve],
        rejecters: [reject],
      })
    }
  })
}

function doPersist(resumeId: string) {
  const entry = persistQueue.get(resumeId)
  if (!entry) return
  persistQueue.delete(resumeId)

  const resume = useResumeStore.getState().resumes.find((r) => r.id === resumeId)
  if (!resume) {
    entry.resolvers.forEach((r) => r())
    return
  }

  db.putResume(resume)
    .then(() => entry.resolvers.forEach((r) => r()))
    .catch((e) => {
      console.error("Failed to persist resume:", e)
      entry.rejecters.forEach((r) => r(e))
    })
}

export function cancelPendingPersist(resumeId: string) {
  const entry = persistQueue.get(resumeId)
  if (entry) {
    clearTimeout(entry.timer)
    persistQueue.delete(resumeId)
  }
}

/** 强制将队列中所有待写入刷入 IndexedDB（页面关闭前调用） */
export function flushPersistAll() {
  const ids = Array.from(persistQueue.keys())
  for (const id of ids) doPersist(id)
}
