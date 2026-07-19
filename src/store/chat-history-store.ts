import { create } from "zustand"

export interface ChatMessage {
  id: string
  role: "user" | "assistant"
  content: string
  timestamp: number
  /** 是否流式中 */
  streaming?: boolean
}

export interface ChatSession {
  id: string
  /** 自动生成: 第一条用户消息的前 30 字 */
  title: string
  /** 关联的简历 id */
  resumeId?: string
  /** 简历名 (冗余存储, 历史中显示用) */
  resumeName?: string
  createdAt: number
  updatedAt: number
  messages: ChatMessage[]
}

interface ChatHistoryState {
  sessions: ChatSession[]
  /** 当前活动 session id — 现在也持久化, 刷新后能恢复上次的对话 */
  currentSessionId: string | null
  hydrated: boolean

  hydrate: () => Promise<void>
  /** 创建一个新 session 并设为 current, 返回 sessionId */
  startSession: (opts?: { resumeId?: string; resumeName?: string }) => string
  /** 在指定 session 追加消息 */
  appendMessage: (sessionId: string, msg: Omit<ChatMessage, "id" | "timestamp">) => ChatMessage
  /** 更新 session 中的某条消息 (用于流式更新) */
  updateMessage: (
    sessionId: string,
    messageId: string,
    updates: Partial<ChatMessage>,
  ) => void
  /** 完成当前 session (只在关闭时做最后清理; 持久化已由 mutate 实时处理) */
  endSession: () => void
  /** 加载一个历史 session 到内存 */
  loadSession: (id: string) => void
  /** 删除一个 session */
  deleteSession: (id: string) => Promise<void>
  /** 清空所有 */
  clearAll: () => Promise<void>
  /** 切换到空状态(新建 session 但不写入) */
  setCurrentSession: (id: string | null) => void
}

const MAX_SESSIONS = 30
const MAX_MESSAGES_PER_SESSION = 100
const STORAGE_KEY = "chatSessions"

/** 持久化格式: 同时存 sessions + currentSessionId, 避免 active session 丢失 */
interface StoredState {
  sessions: ChatSession[]
  currentSessionId: string | null
  version: number
}
const STORAGE_VERSION = 1

/**
 * 持久化防抖: 短时间内多次 mutate 只写一次, 避免每个 chunk 都打 DB。
 * 但保证: 用户刷新页面前最后一次状态一定会被 flush (在 endSession / unmount)。
 */
let persistTimer: ReturnType<typeof setTimeout> | null = null
function schedulePersist(getState: () => ChatHistoryState) {
  if (typeof window === "undefined") return
  if (persistTimer) clearTimeout(persistTimer)
  persistTimer = setTimeout(() => {
    persistNow(getState)
  }, 300)
}

function persistNow(getState: () => ChatHistoryState) {
  if (typeof window === "undefined") return
  const { sessions, currentSessionId } = getState()
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      sessions,
      currentSessionId,
      version: STORAGE_VERSION,
    } satisfies StoredState))
  } catch (e) {
    console.error("Failed to persist chat sessions:", e)
  }
}

/** 立即 flush 一次 (供卸载 / 关键操作使用) */
export function flushChatHistory(getState: () => ChatHistoryState) {
  if (persistTimer) {
    clearTimeout(persistTimer)
    persistTimer = null
  }
  persistNow(getState)
}

/** 仅清理防抖定时器, 不触发 flush — 用于测试隔离 */
export function __clearPersistTimer() {
  if (persistTimer) {
    clearTimeout(persistTimer)
    persistTimer = null
  }
}

export const useChatHistoryStore = create<ChatHistoryState>((set, get) => ({
  sessions: [],
  currentSessionId: null,
  hydrated: false,

  hydrate: async () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) {
        set({ sessions: [], currentSessionId: null, hydrated: true })
        return
      }
      const stored = JSON.parse(raw)
      if (Array.isArray(stored)) {
        // 旧版本: 只有 sessions 数组
        const sessions = stored as ChatSession[]
        const mostRecent = sessions.length > 0
          ? [...sessions].sort((a, b) => b.updatedAt - a.updatedAt)[0]?.id ?? null
          : null
        set({ sessions, currentSessionId: mostRecent, hydrated: true })
        return
      }
      if (stored && typeof stored === "object") {
        const obj = stored as Partial<StoredState>
        const sessions = obj.sessions ?? []
        let currentSessionId = obj.currentSessionId
        if (!currentSessionId && sessions.length > 0) {
          currentSessionId = [...sessions]
            .sort((a, b) => b.updatedAt - a.updatedAt)[0].id
        }
        if (currentSessionId && !sessions.some((s) => s.id === currentSessionId)) {
          currentSessionId = null
        }
        set({ sessions, currentSessionId, hydrated: true })
        return
      }
      set({ sessions: [], currentSessionId: null, hydrated: true })
    } catch (e) {
      console.error("Failed to hydrate chat sessions:", e)
      set({ sessions: [], currentSessionId: null, hydrated: true })
    }
  },

  startSession: ({ resumeId, resumeName } = {}) => {
    const id = crypto.randomUUID()
    const now = Date.now()
    const session: ChatSession = {
      id,
      title: "新对话",
      resumeId,
      resumeName,
      createdAt: now,
      updatedAt: now,
      messages: [],
    }
    set((s) => ({
      sessions: [session, ...s.sessions].slice(0, MAX_SESSIONS),
      currentSessionId: id,
    }))
    // critical state: active session 变化必须立即入库
    // 否则刷新页面会丢失"当前在哪个对话"
    persistNow(get)
    return id
  },

  appendMessage: (sessionId, msg) => {
    const fullMsg: ChatMessage = {
      ...msg,
      id: crypto.randomUUID(),
      timestamp: Date.now(),
    }
    set((s) => ({
      sessions: s.sessions.map((sess) =>
        sess.id === sessionId
          ? {
              ...sess,
              messages: [...sess.messages, fullMsg].slice(-MAX_MESSAGES_PER_SESSION),
              updatedAt: Date.now(),
              // 自动从首条用户消息生成 title
              title:
                sess.title === "新对话" && msg.role === "user"
                  ? msg.content.slice(0, 30) + (msg.content.length > 30 ? "..." : "")
                  : sess.title,
            }
          : sess,
      ),
    }))
    schedulePersist(get)
    return fullMsg
  },

  updateMessage: (sessionId, messageId, updates) => {
    set((s) => ({
      sessions: s.sessions.map((sess) =>
        sess.id === sessionId
          ? {
              ...sess,
              messages: sess.messages.map((m) =>
                m.id === messageId ? { ...m, ...updates } : m,
              ),
              updatedAt: Date.now(),
            }
          : sess,
      ),
    }))
    // 流式更新极频繁, 用更长的防抖
    schedulePersist(get)
  },

  endSession: () => {
    // 立即 flush, 不等防抖
    flushChatHistory(get)
  },

  loadSession: (id) => {
    set({ currentSessionId: id })
    // critical state: 立即入库
    persistNow(get)
  },

  deleteSession: async (id) => {
    set((s) => ({
      sessions: s.sessions.filter((sess) => sess.id !== id),
      currentSessionId: s.currentSessionId === id ? null : s.currentSessionId,
    }))
    // 立即持久化 (删除是用户明确操作)
    persistNow(get)
  },

  clearAll: async () => {
    set({ sessions: [], currentSessionId: null })
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch (e) {
      console.error("Failed to clear chat sessions:", e)
    }
  },

  setCurrentSession: (id) => {
    set({ currentSessionId: id })
    // critical state: 立即入库
    persistNow(get)
  },
}))

/** 从首条用户消息自动生成标题 */
export function autoTitle(messages: ChatMessage[]): string {
  const firstUser = messages.find((m) => m.role === "user")
  if (!firstUser) return "新对话"
  return firstUser.content.slice(0, 30) + (firstUser.content.length > 30 ? "..." : "")
}
