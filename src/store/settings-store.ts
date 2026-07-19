import { create } from "zustand"
import * as db from "@/db"

interface SettingsState {
  apiKeys: Record<string, string>
  baseUrls: Record<string, string>
  provider: string
  model: string
  temperature: number
  maxTokens: number
  templateId: string
  lastJd: string
  jdHistory: Array<{ id: string; text: string; savedAt: number; title?: string }>
  hydrated: boolean
  setApiKey: (provider: string, key: string) => Promise<void>
  setBaseUrl: (provider: string, url: string) => Promise<void>
  setProvider: (p: string) => Promise<void>
  setModel: (m: string) => Promise<void>
  setTemperature: (t: number) => Promise<void>
  setTemplateId: (id: string) => Promise<void>
  setLastJd: (text: string) => Promise<void>
  saveJd: (text: string, title?: string) => Promise<void>
  removeJd: (id: string) => Promise<void>
  hydrate: () => Promise<void>
}

const DEFAULTS = {
  provider: "openai",
  model: "gpt-4o",
  temperature: 0.7,
  maxTokens: 2048,
  templateId: "classic",
}

export const useSettingsStore = create<SettingsState>((set) => ({
  apiKeys: {},
  baseUrls: {},
  ...DEFAULTS,
  lastJd: "",
  jdHistory: [],
  hydrated: false,
  setApiKey: async (provider, key) => {
    const keys = { ...useSettingsStore.getState().apiKeys, [provider]: key }
    set({ apiKeys: keys })
    await db.putSetting("apiKeys", keys)
  },
  setBaseUrl: async (provider, url) => {
    const urls = { ...useSettingsStore.getState().baseUrls, [provider]: url }
    set({ baseUrls: urls })
    await db.putSetting("baseUrls", urls)
  },
  setProvider: async (p) => {
    set({ provider: p })
    await db.putSetting("provider", p)
  },
  setModel: async (m) => {
    set({ model: m })
    await db.putSetting("model", m)
  },
  setTemperature: async (t) => {
    set({ temperature: t })
    await db.putSetting("temperature", t)
  },
  setTemplateId: async (id) => {
    set({ templateId: id })
    await db.putSetting("templateId", id)
  },
  setLastJd: async (text) => {
    set({ lastJd: text })
    await db.putSetting("lastJd", text)
  },
  saveJd: async (text, title) => {
    const trimmed = text.trim()
    if (!trimmed) return
    const id = crypto.randomUUID()
    const entry = { id, text: trimmed, savedAt: Date.now(), title }
    set((s) => {
      const filtered = s.jdHistory.filter((j) => j.text !== trimmed)
      return { jdHistory: [entry, ...filtered].slice(0, 10) }
    })
    const state = useSettingsStore.getState()
    await db.putSetting("jdHistory", state.jdHistory)
  },
  removeJd: async (id) => {
    set((s) => ({ jdHistory: s.jdHistory.filter((j) => j.id !== id) }))
    const state = useSettingsStore.getState()
    await db.putSetting("jdHistory", state.jdHistory)
  },
  hydrate: async () => {
    const [apiKeys, baseUrls, provider, model, temperature, templateId, lastJd, jdHistory] =
      await Promise.all([
        db.getSetting<Record<string, string>>("apiKeys"),
        db.getSetting<Record<string, string>>("baseUrls"),
        db.getSetting<string>("provider"),
        db.getSetting<string>("model"),
        db.getSetting<number>("temperature"),
        db.getSetting<string>("templateId"),
        db.getSetting<string>("lastJd"),
        db.getSetting<Array<{ id: string; text: string; savedAt: number; title?: string }>>(
          "jdHistory",
        ),
      ])
    set({
      apiKeys: apiKeys ?? {},
      baseUrls: baseUrls ?? {},
      provider: provider ?? DEFAULTS.provider,
      model: model ?? DEFAULTS.model,
      temperature: temperature ?? DEFAULTS.temperature,
      templateId: templateId ?? DEFAULTS.templateId,
      lastJd: lastJd ?? "",
      jdHistory: jdHistory ?? [],
      hydrated: true,
    })
  },
}))