import { create } from "zustand"
import type { Resume, ResumeSection } from "@/types/resume"
import * as db from "@/db"
import { useResumeHistoryStore } from "./resume-history-store"

function migrateSection(section: ResumeSection & { content?: string }): ResumeSection | null {
  if (section.kind === "custom" && "content" in section && !("items" in section)) {
    const old = section as ResumeSection & { content: string }
    return {
      kind: "custom",
      title: old.title,
      items: old.content?.trim()
        ? [{ id: crypto.randomUUID(), content: old.content }]
        : [],
    } as ResumeSection
  }
  return null
}

function migrateResume(resume: Resume): Resume {
  let changed = false
  const sections = resume.sections.map((s) => {
    const migrated = migrateSection(s as ResumeSection & { content?: string })
    if (migrated) {
      changed = true
      return migrated
    }
    return s
  })
  if (changed) {
    return { ...resume, sections }
  }
  return resume
}

// ─── IndexedDB 防抖持久化 ────────────────────────────────
// updateResume/editResume 会立即更新 UI (乐观 set)，但 db.putResume 延迟 1s 批量写入。
// 同一份简历在 1s 内的多次更新只产生一次写入，快速输入场景下大幅降低 IO。
// 页面关闭时调用 flushPersistAll() 确保未落盘的数据不丢失。

const PERSIST_DEBOUNCE_MS = 1000

interface PersistEntry {
  timer: ReturnType<typeof setTimeout>
  resolvers: Array<() => void>
  rejecters: Array<(e: Error) => void>
}

const persistQueue = new Map<string, PersistEntry>()

function schedulePersist(resumeId: string): Promise<void> {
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

  // 从 store 读取最新版本（可能有多次累积更新，只写最终版本）
  const resume = useResumeStore.getState().resumes.find((r) => r.id === resumeId)
  if (!resume) {
    // 简历已删除，空兑现所有等待者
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

/** 强制将队列中所有待写入刷入 IndexedDB（页面关闭前调用） */
export function flushPersistAll() {
  const ids = Array.from(persistQueue.keys())
  for (const id of ids) doPersist(id)
}

interface ResumeState {
  resumes: Resume[]
  currentId: string | null
  loading: boolean
  hydrate: () => Promise<void>
  setCurrent: (id: string) => void
  addResume: (r: Resume) => Promise<void>
  /** Only update & persist — no snapshot pushed */
  updateResume: (r: Resume) => Promise<void>
  /** Push snapshot then update & persist */
  editResume: (r: Resume) => void
  deleteResume: (id: string) => Promise<void>
  duplicateResume: (id: string, name?: string) => Promise<void>
}

export const useResumeStore = create<ResumeState>((set, get) => ({
  resumes: [],
  currentId: null,
  loading: true,
  hydrate: async () => {
    const resumes = await db.getResumes()
    const migrated = resumes.map(migrateResume)
    // 如果有数据被迁移, 回写一次确保下次加载不再需要迁移
    const needsWrite = migrated.some((r, i) => r !== resumes[i])
    if (needsWrite) {
      await Promise.all(migrated.map((r) => db.putResume(r)))
    }
    set({ resumes: migrated, loading: false })
  },
  setCurrent: (id) => set({ currentId: id }),
  addResume: async (r) => {
    // 新建需要立即落盘（IndexedDB 中还不存在这条记录）
    await db.putResume(r)
    set((s) => ({ resumes: [...s.resumes, r], currentId: r.id }))
  },

  updateResume: (r) => {
    set((s) => ({ resumes: s.resumes.map((x) => (x.id === r.id ? r : x)) }))
    return schedulePersist(r.id)
  },

  editResume: (r) => {
    const state = get()
    const prev = state.resumes.find((x) => x.id === r.id)
    if (prev && prev !== r) {
      useResumeHistoryStore.getState().pushSnapshot(prev, "编辑简历")
    }
    get().updateResume(r)
  },

  deleteResume: async (id) => {
    // 删除必须立即执行，同时清理防抖队列
    const entry = persistQueue.get(id)
    if (entry) {
      clearTimeout(entry.timer)
      persistQueue.delete(id)
    }
    await db.deleteResume(id)
    set((s) => ({
      resumes: s.resumes.filter((x) => x.id !== id),
      currentId: s.currentId === id ? null : s.currentId,
    }))
  },
  duplicateResume: async (id, name) => {
    const s = get()
    const original = s.resumes.find((r) => r.id === id)
    if (!original) return
    // 智能命名: 如果没指定 name, 则根据现有名字推断下一个版本号
    // 如: "简历" → "简历 (副本)", "简历 (副本)" → "简历 (副本 2)"
    let finalName = name
    if (!finalName) {
      const match = original.name.match(/^(.*?)\s*\(副本(?:\s*(\d+))?\)$/)
      if (match) {
        const base = match[1].trim()
        const n = match[2] ? parseInt(match[2], 10) + 1 : 2
        finalName = `${base} (副本 ${n})`
      } else {
        finalName = `${original.name} (副本)`
      }
    }
    const copy: Resume = {
      ...original,
      id: crypto.randomUUID(),
      name: finalName,
      meta: {
        ...original.meta,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    }
    await db.putResume(copy)
    set((st) => ({ resumes: [...st.resumes, copy], currentId: copy.id }))
  },
}))