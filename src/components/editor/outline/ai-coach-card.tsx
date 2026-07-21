import { Sparkles } from "lucide-react"
import { formatDistanceToNow } from "date-fns"
import { zhCN } from "date-fns/locale"
import { useAIAuditStore } from "@/store/ai-audit-store"
import type { Resume } from "@/types/resume"

export function AICoachCard({ resume }: { resume: Resume | null }) {
  const lastAuditedAt = useAIAuditStore((s) => s.lastAuditedAt)
  const runAudit = useAIAuditStore((s) => s.runAudit)
  const timeAgo = lastAuditedAt ? formatDistanceToNow(lastAuditedAt, { addSuffix: true, locale: zhCN }) : null

  return (
    <div className="px-3 py-2.5">
      <div className="h-px bg-border/10 mb-2.5" />
      <div className="flex items-center gap-2.5">
        <Sparkles className="size-3.5 text-accent shrink-0" />
        <span className="text-xs font-medium text-foreground/65">AI 教练</span>
        <span className="text-[10px] text-muted-foreground/40">深度分析 · 优化</span>
        <div className="ml-auto flex items-center gap-2">
          <button
            onClick={() => { if (resume) runAudit(resume, { force: true }) }}
            className="text-[10px] text-accent/60 hover:text-accent transition-colors"
          >
            体检
          </button>
          <kbd className="text-[10px] text-muted-foreground/30 border border-border/20 rounded px-1 leading-none py-0.5">⌘.</kbd>
          {timeAgo && <span className="text-[10px] text-muted-foreground/30">{timeAgo}</span>}
        </div>
      </div>
    </div>
  )
}
