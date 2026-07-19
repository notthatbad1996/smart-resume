import { useState, useMemo } from "react"
import { useResumeStore } from "@/store/resume-store"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { HealthScore, calculateHealthScore, calculateHealthBreakdown } from "@/components/app/health-score"
import {
  BarChart3,
  X,
  Check,
  FileText,
  Briefcase,
  GraduationCap,
  Code2,
  Award,
  Sparkles,
  type LucideIcon,
} from "lucide-react"
import { cn } from "@/lib/utils"
import type { Resume } from "@/types/resume"

interface CompareDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

const SECTION_ICONS: Record<string, LucideIcon> = {
  experience: Briefcase,
  education: GraduationCap,
  project: Code2,
  skill: Award,
  custom: FileText,
}

const DIMENSION_LABELS: Record<string, string> = {
  completeness: "内容完整",
  quality: "表达质量",
  quantification: "量化成果",
  keywords: "关键词",
}

export function CompareDialog({ open, onOpenChange }: CompareDialogProps) {
  const resumes = useResumeStore((s) => s.resumes)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        if (next.size >= 3) return prev // 最多选 3 份
        next.add(id)
      }
      return next
    })
  }

  const selected = useMemo(
    () => resumes.filter((r) => selectedIds.has(r.id)),
    [resumes, selectedIds],
  )

  const handleClose = () => {
    setSelectedIds(new Set())
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-[min(96vw,1200px)] w-full max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <BarChart3 className="size-5 text-accent" />
            简历对比
          </DialogTitle>
          <DialogDescription>
            选择 2-3 份简历并排对比健康分、板块和内容
          </DialogDescription>
        </DialogHeader>

        {/* 选择区 */}
        <div className="flex flex-wrap gap-2 mb-4">
          {resumes.map((r) => {
            const isSelected = selectedIds.has(r.id)
            return (
              <button
                key={r.id}
                onClick={() => toggleSelect(r.id)}
                className={cn(
                  "inline-flex items-center gap-2 px-3 py-2 rounded-lg border text-sm transition-all",
                  isSelected
                    ? "border-accent bg-accent/10 text-foreground ring-1 ring-accent/30"
                    : "border-border/60 text-muted-foreground hover:border-accent/40 hover:bg-accent/5",
                )}
              >
                <div
                  className={cn(
                    "size-4 rounded border-2 flex items-center justify-center",
                    isSelected
                      ? "border-accent bg-accent text-accent-foreground"
                      : "border-muted-foreground/40",
                  )}
                >
                  {isSelected && <Check className="size-3" />}
                </div>
                <span className="truncate max-w-[120px]">{r.name}</span>
                <HealthScore score={calculateHealthScore(r)} size="sm" variant="solid" showLabel={false} />
              </button>
            )
          })}
        </div>

        {/* 对比区 */}
        {selected.length >= 2 && (
          <div className={cn(
            "grid gap-4",
            selected.length === 2 ? "grid-cols-2" : "grid-cols-3",
          )}>
            {selected.map((resume) => (
              <CompareCard key={resume.id} resume={resume} />
            ))}
          </div>
        )}

        {selected.length < 2 && (
          <div className="py-8 text-center text-sm text-muted-foreground">
            {resumes.length < 2
              ? "至少需要 2 份简历才能对比"
              : "请在上方选择至少 2 份简历（最多 3 份）"}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

function CompareCard({ resume }: { resume: Resume }) {
  const health = calculateHealthBreakdown(resume)
  const score = health.total

  return (
    <div className="rounded-xl border border-border/60 overflow-hidden bg-card">
      {/* 头部 */}
      <div className="p-3 border-b border-border/60 bg-gradient-to-br from-card to-secondary/30">
        <div className="flex items-center gap-2 mb-2">
          <FileText className="size-3.5 text-muted-foreground shrink-0" />
          <span className="text-sm font-semibold truncate">{resume.name}</span>
        </div>
        <div className="flex items-center justify-center py-2">
          <HealthScore score={score} size="md" variant="ring" showLabel />
        </div>
      </div>

      {/* 4 维度条形图 */}
      <div className="p-3 space-y-2">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
          分维度评分
        </div>
        {(["completeness", "quality", "quantification", "keywords"] as const).map((dim) => (
          <div key={dim} className="space-y-0.5">
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-muted-foreground">{DIMENSION_LABELS[dim]}</span>
              <span className="font-mono font-semibold tabular-nums">{health[dim]}</span>
            </div>
            <div className="h-1.5 rounded-full bg-secondary/60 overflow-hidden">
              <div
                className={cn(
                  "h-full rounded-full transition-all",
                  health[dim] >= 18
                    ? "bg-success"
                    : health[dim] >= 10
                      ? "bg-accent"
                      : "bg-muted-foreground/30",
                )}
                style={{ width: `${(health[dim] / 25) * 100}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* 板块概要 */}
      <div className="p-3 border-t border-border/60">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
          板块数
        </div>
        <div className="flex flex-wrap gap-2">
          {resume.sections.map((sec) => {
            const Icon = SECTION_ICONS[sec.kind] ?? FileText
            const count = "items" in sec ? sec.items.length : 1
            return (
              <span
                key={sec.kind}
                className="inline-flex items-center gap-1 text-[11px] text-muted-foreground"
              >
                <Icon className="size-3" />
                {count}
              </span>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export default CompareDialog
