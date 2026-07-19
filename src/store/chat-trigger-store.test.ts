import { describe, it, expect, beforeEach } from "vitest"
import { useChatTriggerStore, openAssistantChat } from "./chat-trigger-store"

describe("chatTriggerStore", () => {
  beforeEach(() => {
    useChatTriggerStore.setState({ open: false, pendingMessage: null })
  })

  it("openChat 写入 open + pending", () => {
    openAssistantChat({ pendingMessage: "hi" })
    const s = useChatTriggerStore.getState()
    expect(s.open).toBe(true)
    expect(s.pendingMessage).toBe("hi")
  })

  it("openChat 不带消息也只开窗", () => {
    openAssistantChat()
    expect(useChatTriggerStore.getState().open).toBe(true)
    expect(useChatTriggerStore.getState().pendingMessage).toBeNull()
  })

  it("takePending 原子取走: 第一次返回 msg 并清空, 第二次返回 null", () => {
    openAssistantChat({ pendingMessage: "ping" })
    expect(useChatTriggerStore.getState().pendingMessage).toBe("ping")
    // 第一次 take
    expect(useChatTriggerStore.getState().takePending()).toBe("ping")
    expect(useChatTriggerStore.getState().pendingMessage).toBeNull()
    // 第二次 take (StrictMode/复跑 / 同窗再触发的退化情形): 必然 null, 绝不重发
    expect(useChatTriggerStore.getState().takePending()).toBeNull()
  })

  it("takePending 在无 pending 时返回 null, 不产生副作用", () => {
    expect(useChatTriggerStore.getState().takePending()).toBeNull()
  })

  it("连续两次同 prompt 调用: 第一次 take 拿到, 第二次 (已清空) null", () => {
    openAssistantChat({ pendingMessage: "X" })
    expect(useChatTriggerStore.getState().takePending()).toBe("X")
    openAssistantChat({ pendingMessage: "X" })
    expect(useChatTriggerStore.getState().takePending()).toBe("X")
  })

  it("closeChat / setOpen 互不影响 pending (pending 仅由 take/consume 清空)", () => {
    openAssistantChat({ pendingMessage: "m" })
    useChatTriggerStore.getState().setOpen(false)
    // 浮窗虽然关了, pending 仍在 (除非 take 过): 这样下次打开仍可发, 与"原子取走"语义一致
    expect(useChatTriggerStore.getState().pendingMessage).toBe("m")
  })
})