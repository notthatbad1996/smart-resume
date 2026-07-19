import { FileText, Clock, ArrowRight } from "lucide-react"
import { Link } from "react-router-dom"
import { useResumeStore } from "@/store/resume-store"
import { calculateHealthScore } from "@/components/app/health-score"
import { ResumeStatusBadge } from "@/components/app/resume-status-badge"
import type { Resume } from "@/types/resume"
import { cn } from "@/lib/utils"

interface ActivityFeedProps {
  resumes: Resume[]
  limit?: number
  className?: string
  /** "horizontal" 横向 chip 条, "vertical" 纵向列表 (默认) */
  variant?: "horizontal" | "vertical"
}

function formatRelativeTime(dateStr: string): string {
  const d = new Date(dateStr)
  const now = new Date()
  const diffMs = now.getTime() - d.getTime()
  const min = 60_000
  const hour = 60 * min
  const day = 24 * hour
  if (diffMs < min) return "刚刚"
  if (diffMs < hour) return `${Math.floor(diffMs / min)} 分钟前`
  if (diffMs < day) return `${Math.floor(diffMs / hour)} 小时前`
  if (diffMs < 7 * day) return `${Math.floor(diffMs / day)} 天前`
  return d.toLocaleDateString("zh-CN", { month: "long", day: "numeric" })
}

export function ActivityFeed({
  resumes,
  limit = 3,
  className,
  variant = "vertical",
}: ActivityFeedProps) {
  const recent = [...resumes]
    .sort((a, b) => new Date(b.meta.updatedAt).getTime() - new Date(a.meta.updatedAt).getTime())
    .slice(0, limit)

  if (recent.length === 0) return null

  if (variant === "horizontal") {
    return <HorizontalFeed recent={recent} className={className} />
  }
  return <VerticalFeed recent={recent} className={className} />
}

function VerticalFeed({
  recent,
  className,
}: {
  recent: Resume[]
  className?: string
}) {
  return (
    <div className={cn("rounded-xl border border-border/60 bg-card/50 overflow-hidden", className)}>
      <div className="px-4 py-2.5 border-b border-border/60 flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.15em] text-muted-foreground">
          <Clock className="size-3" />
          最近编辑
        </div>
        <span className="text-[10px] text-muted-foreground/60">
          {recent.length} 项
        </span>
      </div>
      <div className="divide-y divide-border/40">
        {recent.map((r) => {
          const score = calculateHealthScore(r)
          return (
            <Link
              key={r.id}
              to={`/editor/${r.id}`}
              className="flex items-center gap-3 px-4 py-2.5 hover:bg-secondary/40 transition-colors group"
            >
              <div className="size-8 rounded-md bg-secondary flex items-center justify-center shrink-0">
                <FileText className="size-3.5 text-muted-foreground" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-foreground truncate">
                    {r.name}
                  </span>
                  <ResumeStatusBadge status={undefined} resume={r} size="xs" showIcon={false} />
                </div>
                <div className="text-[10px] text-muted-foreground mt-0.5">
                  {formatRelativeTime(r.meta.updatedAt)} · 健康度 {score}
                </div>
              </div>
              <ArrowRight className="size-3.5 text-muted-foreground/40 group-hover:text-foreground group-hover:translate-x-0.5 transition-all" />
            </Link>
          )
        })}
      </div>
    </div>
  )
}

/**
 * 横向紧凑条: 单行展示最近编辑的简历, 节省垂直空间
 */
function HorizontalFeed({
  recent,
  className,
}: {
  recent: Resume[]
  className?: string
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-2 flex-wrap text-xs",
        className,
      )}
    >
      <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground shrink-0">
        <Clock className="size-3" />
        最近编辑
      </span>
      {recent.map((r) => {
        const score = calculateHealthScore(r)
        return (
          <Link
            key={r.id}
            to={`/editor/${r.id}`}
            className="group inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-border/60 bg-card/40 hover:border-accent/40 hover:bg-accent/5 transition-colors max-w-[200px]"
          >
            <FileText className="size-3 text-muted-foreground shrink-0" />
            <span className="truncate text-foreground/90 group-hover:text-foreground">
              {r.name}
            </span>
            <span className="text-[10px] font-mono text-muted-foreground shrink-0">
              {score}
            </span>
            <ArrowRight className="size-2.5 text-muted-foreground/30 group-hover:text-accent group-hover:translate-x-0.5 transition-all" />
          </Link>
        )
      })}
    </div>
  )
}
