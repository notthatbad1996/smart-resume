import { create } from "zustand"
import { useChatHistoryStore } from "./chat-history-store"

/**
 * AI 教练浮窗的统一触发状态。
 *
 * 之前用 window 事件 (open-chat → chat-send) 在两组件间串联, 存在竞态:
 * open-chat 处理器里同步 setOpen(true) 后立刻派发 chat-send, 而 AssistantChat
 * 是条件挂载的 ({open && <Chat/>}), 那时还未挂载、未注册监听, 消息被静默丢弃。
 *
 * 改用单一 store: 调用方 `openAssistantChat({pendingMessage})` 写入 open + pending;
 * FloatingAIButton 读 open 决定挂载; AssistantChat 读 pending 并在挂载/变更后“原子
 * 取走”该消息发出再清空。`takePending` 是“读取并清空”的原子事务, 保证只发一次,
 * 不被 React StrictMode 的双调用、effect 复戏、cleanup 取消时序吞掉。
 */
/** 消息元数据，用于标记消息类型（JD 匹配、体检等） */
export interface ChatMessageMeta {
  /** 消息类型的标识符 */
  action?: "jd_match" | "insight" | "score" | "chat"
}

/** AI 改写触发器 (section 顶栏的快捷按钮专用) */
export interface RewriteTarget {
  sectionIndex: number
  itemIndex: number
  bulletIndex: number | null
}

interface ChatTriggerState {
  open: boolean
  /** 待发送的消息; AssistantChat 取走后置空 */
  pendingMessage: string | null
  /** 待发送消息的元数据 */
  pendingMeta: ChatMessageMeta | null
  /** AI 改写触发目标 */
  rewriteTarget: RewriteTarget | null
  openChat: (pendingMessage?: string | null, meta?: ChatMessageMeta) => void
  closeChat: () => void
  setOpen: (open: boolean) => void
  /** 原子: 返回当前 pending 并立即清空。AssistantChat 取走后即可安全发出 */
  takePending: () => string | null
  /** 原子: 取走 pendingMeta */
  takePendingMeta: () => ChatMessageMeta | null
  /** 兼容旧调用名 */
  consumePending: () => void
  /** 触发 AI 改写 (通知 BulletEditor / EmptySectionAIDraft) */
  triggerRewrite: (target: RewriteTarget) => void
  clearRewriteTarget: () => void
}

export const useChatTriggerStore = create<ChatTriggerState>((set, get) => ({
  open: false,
  pendingMessage: null,
  pendingMeta: null,
  rewriteTarget: null,
  openChat: (pendingMessage, meta) => {
    set({
      open: true,
      pendingMessage: pendingMessage?.trim() || null,
      pendingMeta: meta ?? null,
    })
    // 当有 pendingMessage(点击了某个操作)时清除当前 session,
    // 让 AssistantChat 新建会话而非继续旧的历史对话
    if (pendingMessage?.trim()) {
      useChatHistoryStore.getState().setCurrentSession(null)
    }
  },
  closeChat: () => set({ open: false }),
  setOpen: (open) => set({ open }),
  takePending: () => {
    const { pendingMessage } = get()
    if (pendingMessage) set({ pendingMessage: null })
    return pendingMessage
  },
  takePendingMeta: () => {
    const { pendingMeta } = get()
    if (pendingMeta) set({ pendingMeta: null })
    return pendingMeta
  },
  consumePending: () => set({ pendingMessage: null }),
  triggerRewrite: (target) => set({ rewriteTarget: target }),
  clearRewriteTarget: () => set({ rewriteTarget: null }),
}))

/** 语义化的入口函数, 供非组件代码/内联入口调用 */
export function openAssistantChat(
  payload?: { pendingMessage?: string; meta?: ChatMessageMeta },
) {
  useChatTriggerStore.getState().openChat(payload?.pendingMessage, payload?.meta)
}