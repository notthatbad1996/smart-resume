import { useState, useCallback } from "react"
import { cn } from "@/lib/utils"
import {
  AlertTriangle,
  AlertCircle,
  Info,
  X,
  Sparkles,
  ArrowRight,
  Wand2,
  MessageSquare,
  Loader2,
  type LucideIcon,
} from "lucide-react"
import { useAIAuditStore } from "@/store/ai-audit-store"
import { openAssistantChat } from "@/store/chat-trigger-store"
import { useResumeStore } from "@/store/resume-store"
import { COACH_PROMPTS } from "@/ai/coach-prompts"
import { toast } from "sonner"
import type { ScoredIssue } from "@/lib/resume-scoring"

type IssueType = "critical" | "improve" | "info"
type IssueActionType = ScoredIssue["actionType"]

interface SectionAISuggestionsProps {
  sectionIndex: number
  /** 可选: 当指定时, 只显示属于该条目 (itemIndex) 的建议 */
  itemIndex?: number
  className?: string
  /** 给 EmptySectionAIDraft 用的 callback (可空, 没传则降级为打开 AI 聊天) */
  onRequestDraft?: () => void
  /** 给 BulletAIPopover 用的 callback (一般不需要, AI chat 也能改写) */
  onRequestRewrite?: (target: ScoredIssue["target"]) => void
}

const TYPE_META: Record<IssueType, { icon: LucideIcon; color: string; bg: string; label: string }> = {
  critical: {
    icon: AlertCircle,
    color: "text-destructive",
    bg: "bg-destructive/8",
    label: "必修",
  },
  improve: {
    icon: AlertTriangle,
    color: "text-accent",
    bg: "bg-accent/8",
    label: "建议改",
  },
  info: {
    icon: Info,
    color: "text-muted-foreground",
    bg: "bg-secondary",
    label: "提示",
  },
}

const ACTION_LABELS: Record<IssueActionType, string> = {
  "scroll": "去填写",
  "ai-chat": "让 AI 帮我写",
  "ai-draft": "AI 起草要点",
  "ai-rewrite": "AI 改写",
  "manual": "查看详情",
}

const ACTION_ICONS: Partial<Record<IssueActionType, LucideIcon>> = {
  "ai-chat": MessageSquare,
  "ai-rewrite": Wand2,
  "ai-draft": Wand2,
}

/** 单个 section / item 下的 AI 建议面板 */
export function SectionAISuggestions({
  sectionIndex,
  itemIndex,
  className,
  onRequestDraft,
  onRequestRewrite,
}: SectionAISuggestionsProps) {
  const allIssues = useAIAuditStore((s) => s.issues)
  const lastAuditedAt = useAIAuditStore((s) => s.lastAuditedAt)
  const dismiss = useAIAuditStore((s) => s.dismissIssue)
  const restore = useAIAuditStore((s) => s.restoreIssue)
  const revalidate = useAIAuditStore((s) => s.revalidateIssue)
  const runAudit = useAIAuditStore((s) => s.runAudit)
  const currentResume = useResumeStore((s) => s.resumes.find((r) => r.id === s.currentId) ?? null)
  const [busyKey, setBusyKey] = useState<string | null>(null)

  // 筛选条件:
  // - 有 itemIndex: 只显示属于该条目的建议
  // - 无 itemIndex: 只显示 section 级建议 (没有指定条目的)
  const issues = allIssues.filter(
    (i) =>
      i.sectionId === currentResume?.sections[sectionIndex]?.id &&
      (itemIndex !== undefined
        ? i.target?.itemIndex === itemIndex
        : i.target?.itemIndex === undefined),
  )
  const hasRun = lastAuditedAt !== null

  const handleAction = useCallback(
    async (issue: ScoredIssue) => {
      if (busyKey) return
      setBusyKey(issue.id)
      try {
        switch (issue.actionType) {
          case "ai-chat": {
            // 打开 AI 教练, 注入 section 上下文
              const secIdx = currentResume?.sections.findIndex(s => s.id === issue.sectionId) ?? -1
              const sec = currentResume?.sections[secIdx]
            const sectionInfo = sec ? `\n\n当前讨论的是「${sec.title}」板块。` : ""
            const basePrompt = promptFor(
              issue.id.includes("summary") ? "summary" : undefined,
              issue,
              currentResume,
            )
            openAssistantChat({ pendingMessage: basePrompt + sectionInfo })
            // 视为已处理 (下次重新评估)
            revalidate(issue.id)
            break
          }
          case "ai-draft": {
            if (onRequestDraft) {
              onRequestDraft()
            } else {
              // 降级: 打开 chat
              const secIdx = currentResume?.sections.findIndex(s => s.id === issue.sectionId) ?? -1
              const secTitle = currentResume?.sections[secIdx]?.title
              openAssistantChat({
                pendingMessage: `请基于我的简历, 为「${secTitle}」板块起草 AI 要点。`,
              })
            }
            revalidate(issue.id)
            break
          }
          case "ai-rewrite": {
            if (onRequestRewrite) {
              onRequestRewrite(issue.target)
            } else {
              // 降级: 打开 chat 让 AI 改写
            const secIdx = currentResume?.sections.findIndex(s => s.id === issue.sectionId) ?? -1
            const sec = currentResume?.sections[secIdx]
              openAssistantChat({
                pendingMessage: `请帮我改写「${sec?.title}」板块的要点: ${issue.title}. ${issue.description}`,
              })
            }
            revalidate(issue.id)
            break
          }
          case "scroll": {
            // 滚动到板块并加高亮
            const scrollIdx = currentResume?.sections.findIndex(s => s.id === issue.sectionId) ?? -1
            const el = document.querySelector(
              `[data-section-index="${scrollIdx}"]`,
            )
            el?.scrollIntoView({ behavior: "smooth", block: "start" })
            el?.classList.add(
              "ring-2",
              "ring-accent/40",
              "ring-offset-2",
              "ring-offset-background",
            )
            setTimeout(() => {
              el?.classList.remove(
                "ring-2",
                "ring-accent/40",
                "ring-offset-2",
                "ring-offset-background",
              )
            }, 1500)
            // 不 revalidate, 滚动本身不解决问题
            break
          }
          case "manual":
            revalidate(issue.id)
            break
        }
      } finally {
        setTimeout(() => setBusyKey(null), 600)
      }
    },
    [busyKey, currentResume, onRequestDraft, onRequestRewrite, revalidate],
  )

  // 没跑过体检 / 该 section 无问题, 都不显示 (空状态仅在已体检后显示)
  if (issues.length === 0) {
    if (hasRun) {
      return (
        <div
          className={cn(
            "mt-3 flex items-center gap-2 rounded-lg border border-success/30 bg-success/5 px-3 py-2 text-[11px] text-success",
            className,
          )}
        >
          <Sparkles className="size-3" />
          <span>这个板块很完善, 暂无 AI 建议</span>
        </div>
      )
    }
    return null
  }

  const totalImpact = issues.reduce((s, i) => s + i.impact, 0)
  const MAX_VISIBLE = 5
  const visibleIssues = issues.slice(0, MAX_VISIBLE)
  const hiddenCount = issues.length - visibleIssues.length

  return (
    <div
      className={cn(
        "mt-3 rounded-lg border border-accent/30 bg-gradient-to-br from-accent/5 to-transparent overflow-hidden",
        className,
      )}
    >
      {/* 头部: AI 建议 + 预计加分 */}
      <div className="flex items-center gap-2 px-3 py-1.5 border-b border-accent/20 bg-accent/8">
        <Sparkles className="size-3 text-accent" />
        <span className="text-[11px] font-semibold text-foreground">
          AI 建议 ({issues.length})
        </span>
        <span className="text-[10px] text-muted-foreground">
          · 预计 +{totalImpact} 分
        </span>
        <div className="flex-1" />
        <span className="text-[10px] text-muted-foreground/70">
          解决后自动消失
        </span>
      </div>

      {/* 建议列表 */}
      <ul className="divide-y divide-accent/10">
        {visibleIssues.map((issue) => {
          const meta = TYPE_META[issue.type]
          const Icon = meta.icon
          const ActionIcon = ACTION_ICONS[issue.actionType] ?? ArrowRight
          const isBusy = busyKey === issue.id
          return (
            <li
              key={issue.id}
              className="flex items-start gap-2.5 px-3 py-2.5 group"
            >
              <span
                className={cn(
                  "size-6 rounded-md flex items-center justify-center shrink-0 mt-0.5",
                  meta.bg,
                  meta.color,
                )}
              >
                <Icon className="size-3.5" />
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[12px] font-semibold text-foreground">
                    {issue.title}
                  </span>
                  <span
                    className={cn(
                      "text-[9px] font-mono font-semibold px-1 py-0.5 rounded",
                      "bg-accent/15 text-accent",
                    )}
                  >
                    +{issue.impact}
                  </span>
                  <span
                    className={cn(
                      "text-[9px] font-medium px-1 py-0.5 rounded",
                      meta.bg,
                      meta.color,
                    )}
                  >
                    {meta.label}
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground leading-relaxed mt-0.5">
                  {issue.description}
                </p>
                <div className="flex items-center gap-1.5 mt-1.5">
                  <button
                    onClick={() => handleAction(issue)}
                    disabled={isBusy}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-accent/15 hover:bg-accent/25 text-accent text-[10.5px] font-medium transition-colors disabled:opacity-50"
                  >
                    {isBusy ? (
                      <Loader2 className="size-2.5 animate-spin" />
                    ) : (
                      <ActionIcon className="size-2.5" />
                    )}
                    {ACTION_LABELS[issue.actionType] ?? "去完善"}
                  </button>
                  <button
                    onClick={() => {
                      // 乐观删除 + toast 撤销
                      const issueSnapshot = issue
                      dismiss(issue.id)
                      toast("已忽略该建议", {
                        description: issue.title,
                        duration: 4000,
                        action: {
                          label: "撤销",
                          onClick: () => {
                            restore(issueSnapshot.id, issueSnapshot)
                            toast.success("已恢复")
                          },
                        },
                      })
                    }}
                    className="inline-flex items-center gap-0.5 px-1.5 py-1 rounded-md text-[10px] text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-colors"
                    title="忽略此建议 (可从设置中重置)"
                  >
                    <X className="size-2.5" />
                    忽略
                  </button>
                </div>
              </div>
            </li>
          )
        })}
      </ul>
      {hiddenCount > 0 && (
        <button
          onClick={() => {
            const resume =
              useResumeStore.getState().resumes.find(
                (r) => r.id === useResumeStore.getState().currentId,
              )
            if (resume) runAudit(resume, { force: true })
            toast.info(`还有 ${hiddenCount} 条次要建议未显示`, {
              description: "已重新评估。请重点处理上面列出的高分问题。",
              duration: 3500,
            })
          }}
          className="block w-full px-3 py-2 text-[10px] text-muted-foreground hover:text-foreground hover:bg-accent/5 border-t border-accent/10 transition-colors"
        >
          还有 {hiddenCount} 条次要建议未显示 · 点此重新评估
        </button>
      )}
    </div>
  )
}

function promptFor(
  key: string | undefined,
  issue: ScoredIssue,
  resume: ReturnType<typeof useResumeStore.getState>["resumes"][number] | null,
): string {
  // summary 走专门的 prompt
  if (key === "summary") {
    const basic = resume?.sections.find((s) => s.kind === "basic")
    const current =
      basic && basic.kind === "basic" ? basic.fields.summary ?? "" : ""
    return `请基于我的简历帮我撰写一段个人简介 (30-200 字, 2-3 句话讲清核心能力 + 求职方向)。\n\n当前简介: "${current || "(空)"}"`
  }
  if (key === "bullets") {
    const title = resume?.sections[resume.sections.findIndex(s => s.id === issue.sectionId)]?.title
    return (
      COACH_PROMPTS.score +
      `\n\n请重点看「${title}」板块, 给出 3-5 条可直接采纳的改写建议。`
    )
  }
  if (key && key in COACH_PROMPTS) {
    return COACH_PROMPTS[key as keyof typeof COACH_PROMPTS]
  }
  return issue.description
}
