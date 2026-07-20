import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { calculateHealthScore } from "@/lib/resume-scoring"
import type { Resume } from "@/types/resume"
import { AlertCircle, FileEdit, Send, Sparkles } from "lucide-react"
import type { LucideIcon } from "lucide-react"

export type ResumeStatus = "empty" | "draft" | "review" | "ready" | "excellent"

interface StatusMeta {
  label: string
  icon: LucideIcon
  className: string
  description: string
}

const STATUS_MAP: Record<ResumeStatus, StatusMeta> = {
  empty: {
    label: "空",
    icon: FileEdit,
    className: "bg-muted text-muted-foreground",
    description: "尚未开始填写",
  },
  draft: {
    label: "待完善",
    icon: AlertCircle,
    className: "bg-destructive/10 text-destructive border-destructive/20",
    description: "还需要补充内容",
  },
  review: {
    label: "进行中",
    icon: FileEdit,
    className: "bg-warning/15 text-warning border-warning/30",
    description: "已过半, 还可更好",
  },
  ready: {
    label: "可投递",
    icon: Send,
    className: "bg-primary/10 text-primary border-primary/20",
    description: "可以开始投递",
  },
  excellent: {
    label: "优秀",
    icon: Sparkles,
    className: "bg-success/10 text-success border-success/20",
    description: "非常完善, 推荐投递",
  },
}

export function getResumeStatus(resume: Resume | null): ResumeStatus {
  if (!resume) return "empty"
  const score = calculateHealthScore(resume)
  if (score === 0) return "empty"
  if (score < 30) return "draft"
  if (score < 60) return "review"
  if (score < 80) return "ready"
  return "excellent"
}

interface ResumeStatusBadgeProps {
  status?: ResumeStatus
  score?: number
  resume?: Resume | null
  size?: "xs" | "sm" | "md"
  showIcon?: boolean
  className?: string
}

export function ResumeStatusBadge({
  status: statusProp,
  score,
  resume,
  size = "sm",
  showIcon = true,
  className,
}: ResumeStatusBadgeProps) {
  const status = statusProp ?? (resume ? getResumeStatus(resume) : "empty")
  const meta = STATUS_MAP[status]
  const Icon = meta.icon

  const sizes = {
    xs: "text-[10px] px-1.5 py-0.5",
    sm: "text-[11px] px-2 py-0.5",
    md: "text-xs px-2.5 py-1",
  }[size]

  return (
    <Badge
      variant="outline"
      className={cn(sizes, meta.className, className)}
      title={score !== undefined ? `${meta.description} · 健康度 ${score}` : meta.description}
    >
      {showIcon && <Icon className="size-2.5" />}
      <span>{meta.label}</span>
    </Badge>
  )
}

export const STATUS_LABELS = STATUS_MAP
