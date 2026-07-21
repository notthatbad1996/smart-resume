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
        className="w-full flex items-center justify-between px-3 py-2 hover:bg-secondary/30 transition-colors duration-150"
      >
        <div className="flex items-center gap-2 min-w-0">
          {fields.name && (
            <span className="size-6 rounded bg-accent/10 text-accent flex items-center justify-center text-xs font-semibold shrink-0">
              {fields.name.charAt(0)}
            </span>
          )}
          <div className="min-w-0 text-left leading-tight">
            {fields.name && <div className="text-xs font-medium text-foreground/90 truncate">{fields.name}</div>}
            {fields.title && <div className="text-[10px] text-muted-foreground/50 truncate">{fields.title}</div>}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div className="w-8 h-1 bg-border/10 rounded-full overflow-hidden">
            <div
              className={cn("h-full rounded-full transition-all duration-500", health >= 80 ? "bg-emerald-400/60" : health >= 50 ? "bg-amber-400/60" : "bg-red-400/60")}
              style={{ width: `${health}%` }}
            />
          </div>
          <ChevronRight className={cn("size-3 text-muted-foreground/25 transition-transform duration-150", collapsed && "rotate-90")} />
        </div>
      </button>
      {!collapsed && (
        <div className="px-3 pb-2 space-y-0.5 text-[10px] text-muted-foreground/50">
          {fields.email && <div className="truncate">{fields.email}</div>}
          {fields.phone && <div className="truncate">{fields.phone}</div>}
          {fields.location && <div className="truncate">{fields.location}</div>}
          {fields.links && fields.links.length > 0 && (
            <div className="flex flex-wrap gap-x-2 pt-0.5">
              {fields.links.slice(0, 2).map((link, i) => (
                <span key={i} className="truncate max-w-[120px] text-accent/60">{link.label || link.url}</span>
              ))}
              {fields.links.length > 2 && <span className="text-muted-foreground/35">+{fields.links.length - 2}</span>}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
