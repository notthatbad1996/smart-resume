import { create } from "zustand"
import * as db from "@/db"

export interface JDMatchRecord {
  id: string
  jdText: string
  jdTitle?: string
  resumeId: string
  resumeName?: string
  /** AI 回答全文 */
  matchSummary: string
  /** 匹配时间 */
  matchedAt: number
}

interface JDMatchState {
  records: JDMatchRecord[]
  hydrated: boolean

  hydrate: () => Promise<void>
  saveMatch: (record: Omit<JDMatchRecord, "id" | "matchedAt">) => Promise<void>
  deleteMatch: (id: string) => Promise<void>
  clearAll: () => Promise<void>
}

const MAX_RECORDS = 50
const STORAGE_KEY = "jdMatchRecords"

export const useJDMatchStore = create<JDMatchState>((set, get) => ({
  records: [],
  hydrated: false,

  hydrate: async () => {
    const records = await db.getSetting<JDMatchRecord[]>(STORAGE_KEY)
    set({ records: records ?? [], hydrated: true })
  },

  saveMatch: async (record) => {
    const entry: JDMatchRecord = {
      ...record,
      id: crypto.randomUUID(),
      matchedAt: Date.now(),
    }
    set((s) => ({
      records: [entry, ...s.records].slice(0, MAX_RECORDS),
    }))
    await db.putSetting(STORAGE_KEY, get().records)
  },

  deleteMatch: async (id) => {
    set((s) => ({
      records: s.records.filter((r) => r.id !== id),
    }))
    await db.putSetting(STORAGE_KEY, get().records)
  },

  clearAll: async () => {
    set({ records: [] })
    await db.putSetting(STORAGE_KEY, [])
  },
}))
