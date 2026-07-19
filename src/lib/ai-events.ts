/**
 * AI 教练窗口的统一入口。
 *
 * 调用 `openAssistantChat({ pendingMessage })` 打开浮窗并 (可选) 自动发出一句。
 * 实际状态由 `@/store/chat-trigger-store` 管理, 这里仅保留语义化函数与类型,
 * 方便已有 import 站点的兼容 (QuickAsk / OptimizePanel / EditorPage 等)。
 */
export interface OpenChatPayload {
  /** 打开后自动发送的消息; 留空则仅打开浮窗 */
  pendingMessage?: string
}

export { openAssistantChat } from "@/store/chat-trigger-store"