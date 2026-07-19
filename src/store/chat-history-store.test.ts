import { describe, it, expect, beforeEach, vi } from "vitest"

// 必须在任何 import 之前注册 localStorage mock (jsdom 已自带, 清理即可)
import { useChatHistoryStore, flushChatHistory, __clearPersistTimer } from "./chat-history-store"

beforeEach(() => {
  localStorage.clear()
  useChatHistoryStore.setState({
    sessions: [],
    currentSessionId: null,
    hydrated: false,
  })
  // 清理可能残留的防抖定时器 (避免上一个测试的 setTimeout 在本测试 fire)
  __clearPersistTimer()
})

describe("chat-history-store 持久化 (localStorage)", () => {
  describe("写入", () => {
    it("startSession 立即写入 localStorage", () => {
      const id = useChatHistoryStore.getState().startSession({ resumeName: "测试" })
      const raw = localStorage.getItem("chatSessions")
      expect(raw).not.toBeNull()
      const stored = JSON.parse(raw!)
      expect(stored.currentSessionId).toBe(id)
      expect(stored.sessions.length).toBe(1)
      expect(useChatHistoryStore.getState().sessions.length).toBe(1)
      expect(useChatHistoryStore.getState().currentSessionId).toBe(id)
    })

    it("endSession 触发 flush", () => {
      useChatHistoryStore.getState().startSession({})
      localStorage.removeItem("chatSessions")
      useChatHistoryStore.getState().endSession()
      // endSession 强制 flush, localStorage 应有数据
      expect(localStorage.getItem("chatSessions")).not.toBeNull()
    })

    it("appendMessage 后等防抖会触发写入", async () => {
      vi.useFakeTimers()
      const id = useChatHistoryStore.getState().startSession({})
      // startSession 已经写入了一次, 清掉
      localStorage.removeItem("chatSessions")
      useChatHistoryStore
        .getState()
        .appendMessage(id, { role: "user", content: "你好" })
      // 防抖期间不应写入
      expect(localStorage.getItem("chatSessions")).toBeNull()
      vi.advanceTimersByTime(500)
      // 防抖后应写入
      const raw = localStorage.getItem("chatSessions")
      expect(raw).not.toBeNull()
      const stored = JSON.parse(raw!)
      expect(stored.sessions[0].messages.length).toBe(1)
      expect(stored.sessions[0].messages[0].content).toBe("你好")
      vi.useRealTimers()
    })

    it("deleteSession 立即写入", () => {
      const id = useChatHistoryStore.getState().startSession({})
      expect(
        JSON.parse(localStorage.getItem("chatSessions")!).sessions.length,
      ).toBe(1)
      useChatHistoryStore.getState().deleteSession(id)
      const raw = localStorage.getItem("chatSessions")
      expect(JSON.parse(raw!).sessions.length).toBe(0)
    })

    it("flushChatHistory 强制写入", () => {
      useChatHistoryStore.getState().startSession({})
      localStorage.removeItem("chatSessions")
      flushChatHistory(useChatHistoryStore.getState)
      expect(localStorage.getItem("chatSessions")).not.toBeNull()
    })

    it("setCurrentSession 立即写入", () => {
      useChatHistoryStore.getState().setCurrentSession("abc")
      const stored = JSON.parse(localStorage.getItem("chatSessions")!)
      expect(stored.currentSessionId).toBe("abc")
    })

    it("loadSession 立即写入", () => {
      useChatHistoryStore.getState().startSession({})
      localStorage.removeItem("chatSessions")
      useChatHistoryStore.getState().loadSession("another-id")
      const stored = JSON.parse(localStorage.getItem("chatSessions")!)
      expect(stored.currentSessionId).toBe("another-id")
    })
  })

  describe("读取 (hydrate)", () => {
    it("hydrate 后能从新格式还原会话 + currentSessionId", async () => {
      const saved = {
        version: 1,
        sessions: [
          {
            id: "x",
            title: "历史对话",
            createdAt: 1,
            updatedAt: 2,
            messages: [
              { id: "m1", role: "user" as const, content: "之前的话", timestamp: 1 },
            ],
          },
        ],
        currentSessionId: "x",
      }
      localStorage.setItem("chatSessions", JSON.stringify(saved))
      await useChatHistoryStore.getState().hydrate()
      expect(useChatHistoryStore.getState().hydrated).toBe(true)
      expect(useChatHistoryStore.getState().sessions.length).toBe(1)
      expect(useChatHistoryStore.getState().sessions[0].title).toBe("历史对话")
      expect(useChatHistoryStore.getState().currentSessionId).toBe("x")
    })

    it("hydrate 兼容旧格式 (只有 sessions 数组)", async () => {
      const saved = [
        {
          id: "x",
          title: "历史对话",
          createdAt: 1,
          updatedAt: 2,
          messages: [],
        },
      ]
      localStorage.setItem("chatSessions", JSON.stringify(saved))
      await useChatHistoryStore.getState().hydrate()
      expect(useChatHistoryStore.getState().sessions.length).toBe(1)
      // 旧格式没有 currentSessionId, 应当回退到最近的 session
      expect(useChatHistoryStore.getState().currentSessionId).toBe("x")
    })

    it("hydrate 在 localStorage 无数据时置空", async () => {
      localStorage.removeItem("chatSessions")
      await useChatHistoryStore.getState().hydrate()
      expect(useChatHistoryStore.getState().hydrated).toBe(true)
      expect(useChatHistoryStore.getState().sessions).toEqual([])
      expect(useChatHistoryStore.getState().currentSessionId).toBeNull()
    })

    it("hydrate 在 localStorage 数据损坏时容错", async () => {
      localStorage.setItem("chatSessions", "not-valid-json{{{")
      await useChatHistoryStore.getState().hydrate()
      expect(useChatHistoryStore.getState().hydrated).toBe(true)
      expect(useChatHistoryStore.getState().sessions).toEqual([])
    })
  })
})
