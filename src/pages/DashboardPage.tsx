import { useNavigate } from "react-router-dom"
import { useResumeStore } from "@/store/resume-store"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { UnifiedScoreRing } from "@/components/app/unified-score-ring"
import { calculateHealthScore } from "@/lib/resume-scoring"
import { EmptyState } from "@/components/app/empty-state"
import { ResumeStatusBadge } from "@/components/app/resume-status-badge"
import { GenerateDialog } from "@/components/dashboard/GenerateDialog"
import { CompareDialog } from "@/components/dashboard/compare-dialog"
import { ActivityFeed } from "@/components/dashboard/activity-feed"
import {
  Plus,
  FileText,
  Search,
  Sparkles,
  Copy,
  Trash2,
  Upload,
  ArrowUpRight,
  TrendingUp,
  Briefcase,
  GraduationCap,
  Code2,
  Award,
  type LucideIcon,
  Wand2,
  Key,
  BarChart3,
} from "lucide-react"
import { useState, useMemo } from "react"
import { exportResumeToFile, importResumeFromFile } from "@/lib/import-export"
import { TemplatePreview } from "@/components/template/TemplatePreview"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { toast } from "sonner"
import type { Resume } from "@/types/resume"
import { cn } from "@/lib/utils"

const sectionKindIcon: Record<string, LucideIcon> = {
  experience: Briefcase,
  education: GraduationCap,
  project: Code2,
  skill: Award,
  custom: FileText,
}

function formatRelative(dateStr: string): string {
  const d = new Date(dateStr)
  const now = new Date()
  const diffMs = now.getTime() - d.getTime()
  const day = 24 * 60 * 60 * 1000
  if (diffMs < 60_000) return "刚刚"
  if (diffMs < 3600_000) return `${Math.floor(diffMs / 60_000)} 分钟前`
  if (diffMs < day) return `${Math.floor(diffMs / 3600_000)} 小时前`
  if (diffMs < 7 * day) return `${Math.floor(diffMs / day)} 天前`
  return d.toLocaleDateString("zh-CN", { month: "long", day: "numeric" })
}

export function DashboardPage() {
  const navigate = useNavigate()
  const resumes = useResumeStore((s) => s.resumes)
  const addResume = useResumeStore((s) => s.addResume)
  const setCurrent = useResumeStore((s) => s.setCurrent)
  const deleteResume = useResumeStore((s) => s.deleteResume)
  const duplicateResume = useResumeStore((s) => s.duplicateResume)
  const [search, setSearch] = useState("")
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const [generateOpen, setGenerateOpen] = useState(false)
  const [compareOpen, setCompareOpen] = useState(false)

  // 统计卡片交互：点击可排序/筛选列表
  type SortMode = "health" | "sections" | null
  const [sortMode, setSortMode] = useState<SortMode>(null)
  const [filterOptimized, setFilterOptimized] = useState(false)

  const handleStatClick = (mode: SortMode | "optimized") => {
    if (mode === "optimized") {
      setFilterOptimized((v) => !v)
      setSortMode(null)
    } else {
      setSortMode((prev) => (prev === mode ? null : mode))
      setFilterOptimized(false)
    }
  }

  const filtered = useMemo(() => {
    let list = resumes

    // 搜索过滤
    if (search) {
      const q = search.toLowerCase()
      list = list.filter((r) => JSON.stringify(r).toLowerCase().includes(q))
    }

    // 已完善筛选
    if (filterOptimized) {
      list = list.filter((r) => calculateHealthScore(r) >= 70)
    }

    // 排序
    if (sortMode === "health") {
      list = [...list].sort((a, b) => calculateHealthScore(b) - calculateHealthScore(a))
    } else if (sortMode === "sections") {
      list = [...list].sort((a, b) => {
        const countA = a.sections.reduce((s, sec) => {
          if (sec.kind === "basic" || sec.kind === "custom") return s + 1
          if ("items" in sec) return s + (sec.items?.length ?? 0)
          return s
        }, 0)
        const countB = b.sections.reduce((s, sec) => {
          if (sec.kind === "basic" || sec.kind === "custom") return s + 1
          if ("items" in sec) return s + (sec.items?.length ?? 0)
          return s
        }, 0)
        return countB - countA
      })
    }

    return list
  }, [resumes, search, sortMode, filterOptimized])

  // 概览统计
  const stats = useMemo(() => {
    const totalScore = resumes.reduce((s, r) => s + calculateHealthScore(r), 0)
    const avg = resumes.length > 0 ? Math.round(totalScore / resumes.length) : 0
    const totalSections = resumes.reduce((s, r) => {
      return (
        s +
        r.sections.reduce((a, sec) => {
          if (sec.kind === "basic" || sec.kind === "custom") return a + 1
          if ("items" in sec) return a + (sec.items?.length ?? 0)
          return a
        }, 0)
      )
    }, 0)
    return {
      count: resumes.length,
      avg,
      totalSections,
      optimized: resumes.filter((r) => calculateHealthScore(r) >= 70).length,
    }
  }, [resumes])

  const handleNew = (preset: "blank" | "ai" = "blank") => {
    const id = crypto.randomUUID()
    const now = new Date().toISOString()
    const name = preset === "ai" ? "AI 生成的简历" : "新简历"
    addResume({
      id,
      name,
      sections: [
        {
          kind: "basic",
          title: "基本信息",
          fields: {
            name: "",
            title: "",
            email: "",
            phone: "",
            location: "",
            links: [],
            summary: "",
          },
        },
        { kind: "experience", title: "工作经历", items: [] },
        { kind: "education", title: "教育背景", items: [] },
        { kind: "skill", title: "技能", items: [] },
      ],
      meta: {
        templateId: "classic",
        createdAt: now,
        updatedAt: now,
      },
    })
    setCurrent(id)
    navigate(`/editor/${id}`)
  }

  const handleImport = async () => {
    const r = await importResumeFromFile()
    if (r) {
      const newResume = { ...r, id: crypto.randomUUID() }
      await addResume(newResume)
      toast.success("导入成功")
    } else {
      toast.error("文件格式有误,请检查文件")
    }
  }

  const openEditor = (r: Resume) => {
    setCurrent(r.id)
    navigate(`/editor/${r.id}`)
  }

  // === 空状态 ===
  if (resumes.length === 0) {
    return (
      <div className="min-h-full bg-glow">
        <div className="max-w-5xl mx-auto px-6 py-12">
          <EmptyState
            variant="hero"
            icon={FileText}
            title="你的求职故事, 从这里开始"
            description="Smart Resume 帮你管理多份简历, 配合 AI 智能优化, 让每一份投递都精准命中。所有数据保存在你的浏览器本地, 隐私零外泄。"
            action={
              <div className="flex flex-col sm:flex-row gap-3 items-center justify-center">
                <Button size="lg" variant="gold" onClick={() => setGenerateOpen(true)}>
                  <Wand2 className="size-4" />
                  一键生成示例简历
                </Button>
                <span className="text-xs text-muted-foreground">或</span>
                <Button size="lg" variant="outline" onClick={() => handleNew("blank")}>
                  <Plus className="size-4" />
                  从空白开始
                </Button>
                <Button size="lg" variant="ghost" onClick={handleImport}>
                  <Upload className="size-4" />
                  导入 JSON
                </Button>
              </div>
            }
          />

          {/* 三步快速上手 */}
          <div className="mt-16">
            <div className="text-center mb-10">
              <div className="text-[11px] uppercase tracking-[0.2em] text-accent font-semibold mb-2">
                How it works
              </div>
              <h3 className="font-display text-3xl text-foreground">三步, 拥有完美简历</h3>
            </div>
            <div className="grid md:grid-cols-3 gap-4">
              {[
                {
                  step: "01",
                  icon: Wand2,
                  title: "选个方向",
                  desc: "告诉我们你的求职方向和经验, 立即生成示例简历。",
                },
                {
                  step: "02",
                  icon: Sparkles,
                  title: "AI 智能优化",
                  desc: "一键 STAR 改写、JD 匹配分析、定制版生成。",
                },
                {
                  step: "03",
                  icon: ArrowUpRight,
                  title: "导出投递",
                  desc: "多套精美模板, 一键导出 PDF。",
                },
              ].map((item, i) => (
                <div
                  key={i}
                  className="card-elevated rounded-xl p-6 relative overflow-hidden group hover:translate-y-[-2px] transition-transform"
                >
                  <div className="font-mono text-xs text-accent mb-3">{item.step}</div>
                  <div className="size-9 rounded-lg bg-accent/10 flex items-center justify-center mb-4 group-hover:bg-accent/20 transition-colors">
                    <item.icon className="size-5 text-accent" strokeWidth={1.8} />
                  </div>
                  <h4 className="text-base font-semibold text-foreground mb-1.5">{item.title}</h4>
                  <p className="text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* 隐私保证 */}
          <div className="mt-12 max-w-2xl mx-auto">
            <div className="flex items-start gap-3 p-4 rounded-xl bg-card border border-border/60">
              <div className="size-8 rounded-lg bg-sage/15 flex items-center justify-center shrink-0">
                <Key className="size-4 text-sage" />
              </div>
              <div>
                <div className="text-sm font-semibold mb-0.5">你的数据, 你的控制</div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  所有简历存于浏览器 IndexedDB, 不上传任何服务器。AI 调用走本地代理, API Key 也只在你本地保存。
                </p>
              </div>
            </div>
          </div>
        </div>

        <GenerateDialog open={generateOpen} onOpenChange={setGenerateOpen} />
      </div>
    )
  }

  return (
    <div className="min-h-full">
      {/* Hero */}
      <section className="border-b border-border/60 bg-glow">
        <div className="max-w-7xl mx-auto px-8 py-10">
          <div className="flex items-end justify-between flex-wrap gap-6">
            <div>
              <div className="text-[11px] uppercase tracking-[0.2em] text-accent font-semibold mb-2">
                Dashboard
              </div>
              <h1 className="font-display text-4xl text-foreground tracking-tight">
                管理你的求职组合
              </h1>
              <p className="text-muted-foreground text-sm mt-2">
                {stats.count} 份简历 · 平均健康度 <span className="text-foreground font-semibold">{stats.avg}</span> ·
                已完善 <span className="text-foreground font-semibold">{stats.optimized}</span> 份
              </p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setCompareOpen(true)} disabled={resumes.length < 2}>
                <BarChart3 className="size-4" />
                对比
              </Button>
              <Button variant="outline" onClick={handleImport}>
                <Upload className="size-4" />
                导入
              </Button>
              <Button variant="outline" onClick={() => setGenerateOpen(true)}>
                <Wand2 className="size-4" />
                生成示例
              </Button>
              <Button variant="gold" onClick={() => handleNew("blank")}>
                <Plus className="size-4" />
                新建空白
              </Button>
            </div>
          </div>

          {/* 统计卡 */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-8">
            <StatCard icon={FileText} label="简历总数" value={stats.count.toString()} />
            <StatCard
              icon={TrendingUp}
              label="平均健康度"
              value={`${stats.avg}`}
              accent={stats.avg >= 70 ? "sage" : stats.avg >= 50 ? "gold" : "ink"}
              active={sortMode === "health"}
              onClick={() => handleStatClick("health")}
            />
            <StatCard
              icon={Sparkles}
              label="已完善"
              value={stats.optimized.toString()}
              active={filterOptimized}
              onClick={() => handleStatClick("optimized")}
            />
            <StatCard
              icon={Code2}
              label="内容板块"
              value={stats.totalSections.toString()}
              active={sortMode === "sections"}
              onClick={() => handleStatClick("sections")}
            />
          </div>
          {(sortMode || filterOptimized) && (
            <div className="mt-2 text-[11px] text-muted-foreground flex items-center gap-2">
              <span>
                {filterOptimized
                  ? `已筛选：健康度 ≥ 70 的简历（${filtered.length} 份）`
                  : sortMode === "health"
                    ? `已排序：按健康度从高到低`
                    : `已排序：按内容板块数从多到少`}
              </span>
              <button
                onClick={() => {
                  setSortMode(null)
                  setFilterOptimized(false)
                }}
                className="text-accent hover:underline"
              >
                清除
              </button>
            </div>
          )}
        </div>
      </section>

      {/* 简历列表 */}
      <section className="max-w-7xl mx-auto px-8 py-8 space-y-5">
        {/* 最近编辑 (横向紧凑条, 不占垂直空间) */}
        {resumes.length > 0 && (
          <ActivityFeed resumes={resumes} limit={3} variant="horizontal" />
        )}

        {/* 所有简历 + 搜索 */}
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <h2 className="text-lg font-semibold">所有简历</h2>
          <div className="relative w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
            <Input
              placeholder="搜索简历内容..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-9"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={Search}
            title="未找到匹配的简历"
            description="试试其他关键词, 或创建一份新简历"
            variant="subtle"
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((resume) => {
              const score = calculateHealthScore(resume)
              return (
                <ResumeCard
                  key={resume.id}
                  resume={resume}
                  score={score}
                  isHovered={hoveredId === resume.id}
                  onHover={setHoveredId}
                  onOpen={() => openEditor(resume)}
                  onDuplicate={() => {
                    duplicateResume(resume.id)
                    toast.success("已复制")
                  }}
                  onExport={() => {
                    exportResumeToFile(resume)
                    toast.success("已导出")
                  }}
                  onDelete={() => setDeleteId(resume.id)}
                />
              )
            })}

            {/* 新建卡 (两个) */}
            <button
              onClick={() => setGenerateOpen(true)}
              className="group card-elevated rounded-xl p-6 flex flex-col items-center justify-center min-h-[260px] text-muted-foreground hover:text-accent transition-all border-2 border-dashed border-border hover:border-accent/60 hover:bg-accent/5"
            >
              <div className="size-12 rounded-xl border-2 border-dashed border-current flex items-center justify-center mb-3 group-hover:scale-110 transition-transform bg-gradient-to-br from-accent/5 to-transparent">
                <Wand2 className="size-5" />
              </div>
              <div className="text-sm font-medium">一键生成示例</div>
              <div className="text-[11px] mt-0.5 opacity-70">填方向 + 年限即可</div>
            </button>
            <button
              onClick={() => handleNew("blank")}
              className="group card-elevated rounded-xl p-6 flex flex-col items-center justify-center min-h-[260px] text-muted-foreground hover:text-foreground transition-all border-2 border-dashed border-border hover:border-foreground/40 hover:bg-secondary/30"
            >
              <div className="size-12 rounded-xl border-2 border-dashed border-current flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                <Plus className="size-5" />
              </div>
              <div className="text-sm font-medium">从空白开始</div>
              <div className="text-[11px] mt-0.5 opacity-70">完全自定义</div>
            </button>
          </div>
        )}
      </section>

      <Dialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>确认删除</DialogTitle>
            <DialogDescription>删除后无法恢复, 确认要删除这份简历吗?</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteId(null)}>
              取消
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (deleteId) {
                  deleteResume(deleteId)
                  toast.success("已删除")
                }
                setDeleteId(null)
              }}
            >
              确认删除
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <GenerateDialog open={generateOpen} onOpenChange={setGenerateOpen} />
      <CompareDialog open={compareOpen} onOpenChange={setCompareOpen} />
    </div>
  )
}

function StatCard({
  icon: Icon,
  label,
  value,
  accent = "ink",
  active = false,
  onClick,
}: {
  icon: LucideIcon
  label: string
  value: string
  accent?: "ink" | "gold" | "sage"
  active?: boolean
  onClick?: () => void
}) {
  return (
    <button
      onClick={onClick}
      disabled={!onClick}
      className={cn(
        "card-elevated rounded-xl p-4 text-left transition-all w-full",
        active && "ring-2 ring-accent/50 bg-accent/5",
        onClick && "cursor-pointer hover:translate-y-[-1px] hover:shadow-md",
        !onClick && "cursor-default",
      )}
    >
      <div className="flex items-center justify-between mb-2">
        <Icon className={cn("size-4", active ? "text-accent" : "text-muted-foreground")} />
      </div>
      <div
        className={cn(
          "font-mono text-2xl font-semibold tabular-nums",
          accent === "gold" && "text-gradient-gold",
          accent === "sage" && "text-sage",
        )}
      >
        {value}
      </div>
      <div className="text-xs text-muted-foreground mt-0.5">{label}</div>
    </button>
  )
}

interface ResumeCardProps {
  resume: Resume
  score: number
  isHovered: boolean
  onHover: (id: string | null) => void
  onOpen: () => void
  onDuplicate: () => void
  onExport: () => void
  onDelete: () => void
}

function ResumeCard({
  resume,
  score,
  isHovered,
  onHover,
  onOpen,
  onDuplicate,
  onExport,
  onDelete,
}: ResumeCardProps) {
  const sectionCounts = useMemo(() => {
    const counts: Record<string, number> = {}
    resume.sections.forEach((s) => {
      if (s.kind === "basic") counts[s.kind] = 1
      else if ("items" in s) counts[s.kind] = (counts[s.kind] ?? 0) + s.items.length
    })
    return counts
  }, [resume])

  return (
    <div
      className="group card-elevated rounded-xl overflow-hidden flex flex-col cursor-pointer"
      onMouseEnter={() => onHover(resume.id)}
      onMouseLeave={() => onHover(null)}
      onClick={onOpen}
    >
      {/* 模板缩略图 */}
      <div className="relative h-32 bg-secondary/40 overflow-hidden border-b border-border/60">
        <div className="absolute inset-0 origin-top-left scale-[0.28] w-[357%] pointer-events-none select-none">
          <TemplatePreview resume={resume} templateId={resume.meta.templateId} onTemplateChange={() => {}} />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-card/60 to-transparent pointer-events-none" />
        <div className="absolute top-3 right-3">
          <UnifiedScoreRing score={score} size="sm" showLabel={false} variant="solid" />
        </div>
      </div>

      {/* 主体 */}
      <div className="p-4 flex-1 flex flex-col">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold text-foreground truncate">{resume.name}</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              {formatRelative(resume.meta.updatedAt)}更新
            </p>
          </div>
          <ResumeStatusBadge resume={resume} size="xs" showIcon={false} />
        </div>

        <div className="flex items-center gap-2 mt-3 text-[11px] text-muted-foreground">
          {Object.entries(sectionCounts).map(([kind, n]) => {
            const Icon = sectionKindIcon[kind]
            if (!Icon) return null
            return (
              <span key={kind} className="inline-flex items-center gap-1">
                <Icon className="size-3" />
                {n}
              </span>
            )
          })}
        </div>

        <div
          className={cn(
            "mt-3 pt-3 border-t border-border/60 flex items-center gap-1 transition-opacity",
            // 移动端无 hover, 始终可见; 桌面端悬停/聚焦时显现
            "opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100",
            isHovered && "sm:opacity-100",
          )}
        >
          <Button
            variant="ghost"
            size="xs"
            onClick={(e) => {
              e.stopPropagation()
              onDuplicate()
            }}
          >
            <Copy className="size-3" />
            复制
          </Button>
          <Button
            variant="ghost"
            size="xs"
            onClick={(e) => {
              e.stopPropagation()
              onExport()
            }}
          >
            导出
          </Button>
          <div className="flex-1" />
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={(e) => {
              e.stopPropagation()
              onDelete()
            }}
            className="hover:text-destructive"
          >
            <Trash2 className="size-3" />
          </Button>
        </div>
      </div>
    </div>
  )
}
