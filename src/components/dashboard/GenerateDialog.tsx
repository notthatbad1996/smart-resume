import { useState, useMemo } from "react"
import { useNavigate } from "react-router-dom"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useResumeStore } from "@/store/resume-store"
import {
  DIRECTIONS,
  YEARS_OPTIONS,
  INDUSTRIES,
  randomName,
  findPreset,
  type Direction,
  type Years,
  type Industry,
} from "@/data/presets"
import {
  Sparkles,
  Dice5,
  ArrowRight,
  Check,
  Loader2,
  Wand2,
  FileText,
  Briefcase,
  GraduationCap,
  Code2,
  X,
} from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

interface GenerateDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function GenerateDialog({ open, onOpenChange }: GenerateDialogProps) {
  const navigate = useNavigate()
  const addResume = useResumeStore((s) => s.addResume)

  const [direction, setDirection] = useState<Direction | null>(null)
  const [years, setYears] = useState<Years | null>(null)
  const [industry, setIndustry] = useState<Industry>("general")
  const [name, setName] = useState("")
  const [previewName, setPreviewName] = useState(() => randomName())
  const [generating, setGenerating] = useState(false)

  // 推断匹配的预设(实时预览)
  const matchedPreset = useMemo(() => {
    if (!direction || !years) return null
    return findPreset(direction, years, industry)
  }, [direction, years, industry])

  const canGenerate = !!direction && !!years

  const handleGenerate = async () => {
    if (!canGenerate || !matchedPreset) return
    setGenerating(true)
    try {
      const resume = matchedPreset.build({ name: name.trim() || undefined })
      await addResume(resume)
      toast.success(`已生成「${resume.name}」`, {
        description: "开始编辑, 让它变成你的故事",
        duration: 3000,
      })
      onOpenChange(false)
      // 短暂延迟让 toast 显示
      setTimeout(() => navigate(`/editor/${resume.id}`), 200)
    } catch (e) {
      toast.error("生成失败, 请重试")
    } finally {
      setGenerating(false)
    }
  }

  const handleReset = () => {
    setDirection(null)
    setYears(null)
    setIndustry("general")
    setName("")
    setPreviewName(randomName())
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span className="size-7 rounded-lg bg-accent/10 flex items-center justify-center">
              <Sparkles className="size-3.5 text-accent" />
            </span>
            一键生成示例简历
          </DialogTitle>
          <DialogDescription>
            告诉我们你的方向, 立即获得一份完整可编辑的简历作为起点
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 mt-2">
          {/* 求职方向 */}
          <div>
            <div className="flex items-baseline justify-between mb-2">
              <Label className="text-sm">
                求职方向 <span className="text-destructive">*</span>
              </Label>
              {direction && (
                <span className="text-[10px] text-muted-foreground">
                  已选 {DIRECTIONS.find((d) => d.value === direction)?.label}
                </span>
              )}
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {DIRECTIONS.map((d) => {
                const active = d.value === direction
                return (
                  <button
                    key={d.value}
                    onClick={() => setDirection(d.value)}
                    className={cn(
                      "group relative flex flex-col items-center gap-1.5 p-3 rounded-lg border transition-all text-center",
                      active
                        ? "border-accent bg-accent/10 shadow-sm"
                        : "border-border hover:border-accent/40 hover:bg-accent/5",
                    )}
                  >
                    {active && (
                      <span className="absolute top-1.5 right-1.5">
                        <Check className="size-3 text-accent" />
                      </span>
                    )}
                    <span
                      className={cn(
                        "size-9 rounded-md flex items-center justify-center transition-colors",
                        active
                          ? "bg-accent/15 text-accent"
                          : "bg-secondary text-muted-foreground group-hover:bg-accent/8 group-hover:text-accent",
                      )}
                    >
                      <d.icon className="size-4" />
                    </span>
                    <span
                      className={cn(
                        "text-xs font-medium min-h-[2rem] flex items-center leading-tight",
                        active ? "text-foreground" : "text-foreground/80",
                      )}
                    >
                      {d.label}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* 工作年限 */}
          <div>
            <div className="flex items-baseline justify-between mb-2">
              <Label className="text-sm">
                工作年限 <span className="text-destructive">*</span>
              </Label>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {YEARS_OPTIONS.map((y) => {
                const active = y.value === years
                return (
                  <button
                    key={y.value}
                    onClick={() => setYears(y.value)}
                    className={cn(
                      "flex flex-col items-start gap-0.5 p-2.5 rounded-lg border text-left transition-all",
                      active
                        ? "border-accent bg-accent/10 shadow-sm"
                        : "border-border hover:border-accent/40 hover:bg-accent/5",
                    )}
                  >
                    <span className="text-sm font-semibold">{y.label}</span>
                    <span className="text-[10px] text-muted-foreground">
                      {y.description}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* 行业 (可选) */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-sm mb-1.5 block">行业</Label>
              <Select value={industry} onValueChange={(v) => setIndustry(v as Industry)}>
                <SelectTrigger className="h-9">
                  <SelectValue>{INDUSTRIES.find((i) => i.value === industry)?.label}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {INDUSTRIES.map((i) => (
                    <SelectItem key={i.value} value={i.value}>
                      {i.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-sm mb-1.5 block">姓名(可选)</Label>
              <div className="relative flex gap-1">
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="留空则随机"
                  className="pr-9"
                  maxLength={20}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => setName(randomName())}
                  title="随机一个名字"
                  className="absolute right-0.5 top-0.5 text-muted-foreground hover:text-accent"
                >
                  <Dice5 className="size-4" />
                </Button>
              </div>
            </div>
          </div>

          {/* 实时预览 */}
          {matchedPreset && (
            <div className="rounded-xl border border-accent/30 bg-accent/5 overflow-hidden">
              <div className="px-4 py-2.5 border-b border-accent/20 bg-accent/10 flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-accent-foreground text-accent flex items-center gap-1.5">
                  <Wand2 className="size-3" />
                  将生成
                </span>
                <button
                  onClick={handleReset}
                  className="text-[10px] text-muted-foreground hover:text-foreground inline-flex items-center gap-0.5"
                >
                  <X className="size-2.5" />
                  重选
                </button>
              </div>
              <div className="p-4 space-y-3">
                <div>
                  <div className="font-display text-lg text-foreground">
                    {name.trim() || previewName} · {DIRECTIONS.find((d) => d.value === direction)?.label}
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    {matchedPreset.description} · 模板 {matchedPreset.build({}).meta.templateId === "modern" ? "现代" : matchedPreset.build({}).meta.templateId === "minimal" ? "极简" : "经典"}
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  <PreviewStat icon={Briefcase} label="工作经历" count={countItems(matchedPreset, "experience")} />
                  <PreviewStat icon={Code2} label="项目" count={countItems(matchedPreset, "project")} />
                  <PreviewStat icon={GraduationCap} label="教育" count={countItems(matchedPreset, "education")} />
                  <PreviewStat icon={FileText} label="技能" count={countItems(matchedPreset, "skill")} />
                </div>
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="mt-4 gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button
            variant="gold"
            onClick={handleGenerate}
            disabled={!canGenerate || generating}
            className="min-w-[140px]"
          >
            {generating ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                生成中…
              </>
            ) : (
              <>
                <Sparkles className="size-4" />
                生成示例
                <ArrowRight className="size-3.5" />
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function PreviewStat({
  icon: Icon,
  label,
  count,
}: {
  icon: typeof FileText
  label: string
  count: number
}) {
  return (
    <div className="flex items-center gap-1.5 text-foreground/80">
      <Icon className="size-3 text-muted-foreground" />
      <span>
        {label} <span className="font-mono font-semibold text-foreground">{count}</span>
      </span>
    </div>
  )
}

function countItems(
  preset: ReturnType<typeof findPreset>,
  kind: "experience" | "project" | "education" | "skill",
): number {
  const sample = preset.build({ name: "" })
  const section = sample.sections.find((s) => s.kind === kind)
  if (!section) return 0
  if (section.kind === "basic" || section.kind === "custom") return 0
  return section.items.length
}
