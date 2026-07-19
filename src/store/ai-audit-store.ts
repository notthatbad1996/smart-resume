import { create } from "zustand"
import type { Resume } from "@/types/resume"
import {
  getAuditIssues,
  getTotalImpact,
  type ScoredIssue,
} from "@/lib/resume-scoring"

interface AIAuditState {
  /** 当前简历的体检结果 (与 currentResume 对应) */
  issues: ScoredIssue[]
  /** 上次体检时间戳 (用于 "刚刚 / 1 分钟前" 提示) */
  lastAuditedAt: number | null
  /** 当前简历 id (用于切换简历时重置) */
  resumeId: string | null
  /** 用户已"忽略"的 issue id 集合 (持久化, 不会重新出现) */
  dismissed: Set<string>
  /** 体检是否进行中 (目前是同步的, 留给未来异步扩展) */
  isAuditing: boolean

  /**
   * 跑一次体检: 计算所有 issues, 但尊重 dismissed 集合。
   * 同一份简历 1 秒内多次调用直接复用上次结果, 避免抖动。
   * @param opts.force  - 强制体检（点击按钮时），会重置 dismissed
   * @param opts.silent - 静默体检（自动触发时），不触发任何 UI 反馈
   */
  runAudit: (resume: Resume, opts?: { force?: boolean; silent?: boolean }) => void
  /** 清空当前结果 (切到其他简历时调用) */
  reset: () => void
  /** 主动忽略某条 issue */
  dismissIssue: (issueId: string) => void
  /** 恢复被忽略的 issue (从 dismissed 集合移除并重新加入) */
  restoreIssue: (issueId: string, issue?: ScoredIssue) => void
  /** 重新评估某条 issue (用户编辑后, 由 SectionAISuggestions 内部调用) */
  revalidateIssue: (issueId: string) => void
  /** 检查 issue 是否还存在 (用于外部组件判断"是否解决了") */
  isIssueResolved: (issueId: string) => boolean
  /** 总预估加分 */
  totalImpact: () => number
}

const DEBOUNCE_MS = 1000

export const useAIAuditStore = create<AIAuditState>((set, get) => {
  let lastRunAt = 0
  let lastResumeId: string | null = null

  return {
    issues: [],
    lastAuditedAt: null,
    resumeId: null,
    dismissed: new Set(),
    isAuditing: false,

    runAudit: (resume, opts) => {
      const now = Date.now()
      const { dismissed } = get()
      const isNewResume = lastResumeId !== resume.id

      // 静默体检（自动触发，如简历切换、编辑后的自动重跑）：不重置 dismissed，
      // 但更新 lastAuditedAt 确保脉冲指示器正确熄灭
      if (opts?.silent && !isNewResume && !opts?.force) {
        const all = getAuditIssues(resume)
        const validDismissed = new Set(
          Array.from(dismissed).filter((id) => all.some((i) => i.id === id)),
        )
        const visible = all.filter((i) => !validDismissed.has(i.id))
        set({
          issues: visible,
          dismissed: validDismissed,
          resumeId: resume.id,
          lastAuditedAt: now,
        })
        lastRunAt = now
        return
      }

      // 手动点 "体检" 按钮: 重置 dismissed, 让用户能重新看到之前忽略过的建议
      // 解决 "点击体检不重新触发" 的误判 (其实跑了, 但被 dismissed 过滤了)
      if (isNewResume || opts?.force) {
        lastResumeId = resume.id
        lastRunAt = now
        const all = getAuditIssues(resume)
        set({
          resumeId: resume.id,
          dismissed: new Set(),
          issues: all,
          lastAuditedAt: now,
        })
        return
      }
      // 同一份简历、同一轮编辑: 短时间内不重跑 (避免每个字符变都跑一次)
      if (now - lastRunAt < DEBOUNCE_MS) return
      lastRunAt = now

      const all = getAuditIssues(resume)
      // 保留 dismissed 中的项: 同一份简历上被忽略的建议不应反复出现
      // 但只保留 ID 仍存在于重新计算结果中的项 (底层问题可能已修复)
      const validDismissed = new Set(
        Array.from(dismissed).filter((id) => all.some((i) => i.id === id)),
      )
      const visible = all.filter((i) => !validDismissed.has(i.id))
      set({
        issues: visible,
        dismissed: validDismissed,
        lastAuditedAt: now,
        resumeId: resume.id,
      })
    },

    reset: () => {
      lastRunAt = 0
      lastResumeId = null
      set({
        issues: [],
        lastAuditedAt: null,
        resumeId: null,
        dismissed: new Set(),
        isAuditing: false,
      })
    },

    dismissIssue: (issueId) => {
      const dismissed = new Set(get().dismissed)
      dismissed.add(issueId)
      set({
        dismissed,
        issues: get().issues.filter((i) => i.id !== issueId),
      })
    },

    restoreIssue: (issueId, issue) => {
      const dismissed = new Set(get().dismissed)
      dismissed.delete(issueId)
      if (issue) {
        // 提供 issue 快照: 直接插入
        const exists = get().issues.some((i) => i.id === issueId)
        if (!exists) {
          const next = [...get().issues, issue].sort(
            (a, b) => b.impact - a.impact,
          )
          set({ dismissed, issues: next })
          return
        }
      }
      set({ dismissed })
    },

    revalidateIssue: (issueId) => {
      // 从 issues 列表里删除, 下次 runAudit 会重新评估
      set({
        issues: get().issues.filter((i) => i.id !== issueId),
      })
    },

    isIssueResolved: (issueId) => {
      return !get().issues.some((i) => i.id === issueId)
    },

    totalImpact: () => getTotalImpact(get().issues),
  }
})
