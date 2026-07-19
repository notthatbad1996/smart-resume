import { describe, it, expect, beforeEach } from "vitest"
import { render, screen, waitFor } from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"
import { useChatTriggerStore } from "@/store/chat-trigger-store"
import { useAIStore } from "@/store/ai-store"
import { useSettingsStore } from "@/store/settings-store"
import { AssistantChat } from "./assistant-chat"

// 让 streamChat 在测试里产出固定片段
async function* fakeStream(): AsyncGenerator<string, void, unknown> {
  yield "a"
  yield "b"
  yield "c"
}

beforeEach(() => {
  // 重置所有相关 store
  useChatTriggerStore.setState({ open: false, pendingMessage: null })
  useAIStore.setState({
    streaming: false,
    error: null,
    abortController: null,
    streamChat: (() => fakeStream()) as unknown as ReturnType<typeof useAIStore.getState>["streamChat"],
    cancel: () => {},
  })
  useSettingsStore.setState((s) => ({
    ...s,
    apiKeys: { ...s.apiKeys, openai: "sk-test" },
    provider: "openai",
  }))
})

describe("AssistantChat · pendingMessage 闭环", () => {
  it("openChat(pending) 打开浮窗并自动发出 pending (出现该消息的用户气泡)", async () => {
    render(<MemoryRouter><AssistantChat /></MemoryRouter>)
    // 此时 open=false, 组件 return null
    expect(screen.queryByText("AI 求职教练")).toBeNull()

    // 触发: 携带 pending 打开
    useChatTriggerStore.getState().openChat("请给简历体检")
    // 用 act/waitFor 等 React 处理 state + effect
    await waitFor(() => {
      expect(screen.getByText("AI 求职教练")).toBeTruthy()
    })

    // 用户气泡应出现 (pending 已发出)
    await waitFor(
      () => {
        expect(screen.getByText("请给简历体检")).toBeTruthy()
      },
      { timeout: 2000 },
    )
  })

  it("StrictMode 风格双调用挂载: pending 仍发一次 (用户气泡唯一)", async () => {
    // 用真实 StrictMode 包裹, 模拟开发模式下的 "effect执行→cleanup→再执行"
    const { StrictMode } = await import("react")
    render(
      <MemoryRouter>
        <StrictMode>
          <AssistantChat />
        </StrictMode>
      </MemoryRouter>,
    )
    useChatTriggerStore.getState().openChat("唯一一次")
    await waitFor(() => expect(screen.getByText("AI 求职教练")).toBeTruthy(), { timeout: 2000 })
    await new Promise((r) => setTimeout(r, 200))
    // 用户气泡存在的节点数: 严格应恰好 1 (StrictMode 不引发重发)
    const bubbles = screen.getAllByText("唯一一次")
    expect(bubbles.length).toBe(1)
  })

  it("已开浮窗内再次 pending: 第二条也发出", async () => {
    render(<MemoryRouter><AssistantChat /></MemoryRouter>)
    useChatTriggerStore.getState().openChat("first")
    await waitFor(() => expect(screen.getByText("first")).toBeTruthy(), { timeout: 2000 })
    await new Promise((r) => setTimeout(r, 100))
    useChatTriggerStore.getState().openChat("second")
    await waitFor(() => expect(screen.getByText("second")).toBeTruthy(), { timeout: 2000 })
  })
})