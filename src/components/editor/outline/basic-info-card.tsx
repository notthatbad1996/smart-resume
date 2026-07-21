import { useState } from "react"
import { cn } from "@/lib/utils"
import { ChevronRight } from "lucide-react"
import { calculateHealthScore } from "@/lib/resume-scoring"
import type { ResumeSection, Resume } from "@/types/resume"

export function BasicInfoCard({ sections, resume }: { sections: readonly ResumeSection[]; resume: Resume | null }) {
  const basic = sections.find((s) => s.kind === "basic")
  const [collapsed, setCollapsed] = useState(false)
  if (!basic || basic.kind !== "basic") return null
  const { fields } = basic
  const hasAny = fields.name || fields.title || fields.email || fields.phone || fields.location
  if (!hasAny) return null

  const health = resume ? calculateHealthScore(resume) : 0

  return (
    <div className="border-b border-border/10">
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="w-full flex items-center justify-between px-3 py-2.5 hover:bg-cream transition-colors duration-150"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          {fields.name && (
            <span className="size-7 rounded-lg bg-accent/15 text-accent flex items-center justify-center text-sm font-semibold shrink-0">
              {fields.name.charAt(0)}
            </span>
          )}
          <div className="min-w-0 text-left leading-tight space-y-0.5">
            {fields.name && <div className="text-sm font-medium text-foreground/90 truncate">{fields.name}</div>}
            {fields.title && <div className="text-[11px] text-muted-foreground/50 truncate">{fields.title}</div>}
          </div>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="flex items-center gap-1.5">
            <span className={cn("text-[9px] font-semibold tabular-nums", health >= 80 ? "text-emerald-500/60" : health >= 50 ? "text-amber-500/60" : "text-red-500/60")}>{health}</span>
            <div className="w-10 h-1 bg-border/10 rounded-full overflow-hidden">
              <div
                className={cn("h-full rounded-full transition-all duration-500", health >= 80 ? "bg-emerald-400/50" : health >= 50 ? "bg-amber-400/50" : "bg-red-400/50")}
                style={{ width: `${health}%` }}
              />
            </div>
          </div>
          <ChevronRight className={cn("size-3 text-muted-foreground/30 transition-transform duration-150", collapsed && "rotate-90")} />
        </div>
      </button>
      {!collapsed && (
        <div className="px-3 pb-2.5 space-y-0.5 text-[11px] text-muted-foreground/55">
          {fields.email && <div className="truncate">{fields.email}</div>}
          {fields.phone && <div className="truncate">{fields.phone}</div>}
          {fields.location && <div className="truncate">{fields.location}</div>}
          {fields.links && fields.links.length > 0 && (
            <div className="flex flex-wrap gap-x-2.5 pt-0.5">
              {fields.links.slice(0, 2).map((link, i) => (
                <span key={i} className="truncate max-w-[130px] text-accent/60">{link.label || link.url}</span>
              ))}
              {fields.links.length > 2 && <span className="text-muted-foreground/40">+{fields.links.length - 2}</span>}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
