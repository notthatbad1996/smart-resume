import { create } from "zustand"
import type { Resume } from "@/types/resume"
import * as db from "@/db"
import { migrateAll } from "@/db/migrations"
import { schedulePersist, cancelPendingPersist } from "@/db/persist"
import { useResumeHistoryStore } from "./resume-history-store"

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
    const migrated = await migrateAll(resumes)
    set({ resumes: migrated, loading: false })
  },
  setCurrent: (id) => set({ currentId: id }),
  addResume: async (r) => {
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
    cancelPendingPersist(id)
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
