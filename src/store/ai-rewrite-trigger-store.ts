import { create } from "zustand"

/**
 * AI 改写触发器 (section 顶栏的快捷按钮专用)。
 *
 * 概念分层:
 * - 快速改写 (quick rewrite): section 顶栏 / 每条 bullet 的 AI 改写按钮
 *   → 直接打开 BulletAIPopover 或 EmptySectionAIDraft, 用户确认后即时应用到简历
 * - AI 教练聊天 (coach chat): 右侧 AI 教练面板的 "AI 能力" 区
 *   → 打开 AssistantChat 浮窗, 用户与 AI 多轮对话
 *
 * 之前混淆了: section 顶按钮调了 openAssistantChat, 给用户"按钮消失"的错觉
 * 现在 section 顶按钮只触发"快速改写", 通过本 store 通知 BulletEditor / EmptySectionAIDraft
 */
export interface RewriteTarget {
  /** 板块索引 */
  sectionIndex: number
  /** 条目索引 (对于 experience/project/education, 空板块用 0) */
  itemIndex: number
  /** 要点索引: null = 起草 (空板块), 0+ = 改写第 N 条 */
  bulletIndex: number | null
}

interface AIRewriteTriggerState {
  target: RewriteTarget | null
  /** 触发某个板块的 AI 改写 (空板块: 起草; 非空: 改写第一条) */
  trigger: (target: RewriteTarget) => void
  clear: () => void
}

export const useAIRewriteTrigger = create<AIRewriteTriggerState>((set) => ({
  target: null,
  trigger: (target) => set({ target }),
  clear: () => set({ target: null }),
}))
