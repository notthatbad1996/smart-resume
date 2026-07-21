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
    <div className="px-3 py-2.5 rounded-lg bg-accent/[0.03] border border-accent/10">
      <div className="flex items-center gap-2.5">
        <Sparkles className="size-4 text-accent shrink-0" />
        <div className="flex-1 min-w-0">
          <div className="font-medium text-foreground/80 text-xs">AI 教练</div>
          <div className="text-[10px] text-muted-foreground/45">深度分析 · 改写 · 优化</div>
          <div className="flex items-center gap-3 mt-1.5">
            <button
              onClick={() => { if (resume) runAudit(resume, { force: true }) }}
              className="text-[10px] font-medium text-accent hover:text-accent/80 transition-colors"
            >
              立即体检
            </button>
            <kbd className="text-[10px] text-muted-foreground/30 px-1.5 py-0.5 rounded border border-border/30">⌘.</kbd>
            {timeAgo && <span className="text-[10px] text-muted-foreground/30">{timeAgo}</span>}
          </div>
        </div>
      </div>
    </div>
  )
}
