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
    <div className="rounded-lg bg-cream/70 border border-accent/15 px-3.5 py-3">
      <div className="flex items-start gap-3">
        <div className="size-7 rounded-lg bg-accent/15 flex items-center justify-center shrink-0 mt-0.5">
          <Sparkles className="size-3.5 text-accent" />
        </div>
        <div className="min-w-0">
          <div className="text-xs font-medium text-foreground/85">AI 教练</div>
          <div className="text-[11px] text-muted-foreground/55 mt-0.5 leading-relaxed">
            对整份简历进行深度分析、针对性改写与优化建议
          </div>
          <div className="flex items-center gap-3 mt-2">
            <button
              onClick={() => { if (resume) runAudit(resume, { force: true }) }}
              className="text-[10px] font-medium text-accent hover:text-accent/80 transition-colors"
            >
              立即体检
            </button>
            {timeAgo && <span className="text-[10px] text-muted-foreground/35">{timeAgo}</span>}
            <kbd className="text-[10px] text-muted-foreground/30 ml-auto px-1.5 py-0.5 rounded border border-border/20">⌘.</kbd>
          </div>
        </div>
      </div>
    </div>
  )
}
