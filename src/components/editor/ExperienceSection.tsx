import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { MonthPicker } from "@/components/ui/date-picker"
import { Plus, Sparkles } from "lucide-react"
import { BulletEditor } from "./BulletEditor"
import { EmptySectionAIDraft } from "./EmptySectionAIDraft"
import { SectionAISuggestions } from "./section-ai-suggestions"
import { useResumeStore } from "@/store/resume-store"
import { ItemToolbar } from "./sortable-list"
import type { Experience } from "@/types/resume"

interface ExperienceSectionProps {
  items: Experience[]
  onChange: (items: Experience[]) => void
  onAIRewrite?: (
    itemIndex: number,
    bulletIndex: number,
    rewritten: string,
  ) => void
  sectionIndex?: number
}

export function ExperienceSection({
  items,
  onChange,
  onAIRewrite,
  sectionIndex,
}: ExperienceSectionProps) {
  const resumeId = useResumeStore((s) => s.currentId) ?? undefined

  const updateItem = (i: number, item: Experience) => {
    const next = [...items]
    next[i] = item
    onChange(next)
  }

  const moveItem = (from: number, to: number) => {
    if (from === to) return
    const next = [...items]
    const [moved] = next.splice(from, 1)
    next.splice(to, 0, moved)
    onChange(next)
  }

  return (
    <div className="space-y-3">
      {items.map((item, index) => (
        <Card
          key={item.id}
          data-section-index={sectionIndex}
          data-item-index={index}
          className="border-border/60 bg-secondary/20 hover:bg-secondary/30 transition-colors"
        >
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center justify-between -mb-1 gap-2">
              <CardHeader
                index={index}
                title={item.company}
                subtitle={item.role}
                placeholder="新工作经历"
              />
              <ItemToolbar
                onMoveUp={index > 0 ? () => moveItem(index, index - 1) : undefined}
                onMoveDown={index < items.length - 1 ? () => moveItem(index, index + 1) : undefined}
                onDelete={() => onChange(items.filter((_, i) => i !== index))}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-[11px] text-muted-foreground mb-1 block">公司</Label>
                <Input
                  value={item.company}
                  onChange={(e) => updateItem(index, { ...item, company: e.target.value })}
                  placeholder="阿里巴巴 / 字节跳动"
                />
              </div>
              <div>
                <Label className="text-[11px] text-muted-foreground mb-1 block">职位</Label>
                <Input
                  value={item.role}
                  onChange={(e) => updateItem(index, { ...item, role: e.target.value })}
                  placeholder="前端工程师"
                />
              </div>
              <div>
                <Label className="text-[11px] text-muted-foreground mb-1 block">开始</Label>
                <MonthPicker
                  value={item.startDate}
                  onChange={(v) => updateItem(index, { ...item, startDate: v })}
                />
              </div>
              <div>
                <Label className="text-[11px] text-muted-foreground mb-1 block">结束</Label>
                <MonthPicker
                  value={item.endDate}
                  onChange={(v) => updateItem(index, { ...item, endDate: v })}
                  allowPresent
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <Label className="text-[11px] text-muted-foreground">工作要点</Label>
                {onAIRewrite && (
                  <span className="text-[10px] text-muted-foreground/70">
                    <SparklesHint /> 悬停要点可点 AI 优化
                  </span>
                )}
              </div>
              <BulletEditor
                bullets={item.bullets}
                onChange={(bullets) => updateItem(index, { ...item, bullets })}
                onAIRewrite={
                  onAIRewrite
                    ? (bi, text) => onAIRewrite(index, bi, text)
                    : undefined
                }
                resumeId={resumeId}
                target={
                  sectionIndex !== undefined
                    ? { sectionIndex, itemIndex: index }
                    : undefined
                }
              />
              {item.bullets.filter((b) => b.trim()).length === 0 && (
                <EmptySectionAIDraft
                  company={item.company}
                  role={item.role}
                  startDate={item.startDate}
                  endDate={item.endDate}
                  resumeId={resumeId}
                  target={
                    sectionIndex !== undefined
                      ? { sectionIndex, itemIndex: index }
                      : undefined
                  }
                  onAccept={(bullets) => updateItem(index, { ...item, bullets })}
                />
              )}
            </div>

            {/* 条目级别的 AI 建议 */}
            {sectionIndex !== undefined && (
              <SectionAISuggestions sectionIndex={sectionIndex} itemIndex={index} />
            )}
          </CardContent>
        </Card>
      ))}
      <Button
        variant="outline"
        onClick={() =>
          onChange([
            ...items,
            {
              id: crypto.randomUUID(),
              company: "",
              role: "",
              startDate: "",
              endDate: "",
              bullets: [""],
            },
          ])
        }
        className="w-full border-dashed"
      >
        <Plus className="size-3.5" />
        添加工作经历
      </Button>
    </div>
  )
}

/**
 * 复用的卡片头: #编号 + 主标题(公司/学校/项目) + 副标题(职位/专业/角色)
 * 不再用图标表达板块类型 (板块类型已由 SectionWrapper 头部说明)
 *
 * 注意：删除按钮已移至 ItemToolbar 中，本组件只显示标题信息。
 */
export function CardHeader({
  index,
  title,
  subtitle,
  placeholder,
}: {
  index: number
  title?: string
  subtitle?: string
  placeholder: string
}) {
  return (
    <div className="min-w-0 flex-1">
      <div className="flex items-baseline gap-2">
        <span className="font-mono text-[10px] text-muted-foreground/50 tabular-nums">
          #{String(index + 1).padStart(2, "0")}
        </span>
        <span className="text-sm font-semibold text-foreground truncate">
          {title || placeholder}
        </span>
      </div>
      {subtitle && (
        <div className="text-[11px] text-muted-foreground mt-0.5 ml-7 truncate">
          {subtitle}
        </div>
      )}
    </div>
  )
}

function SparklesHint() {
  return (
    <span className="inline-flex items-center gap-0.5">
      <Sparkles className="size-3 text-accent" />
    </span>
  )
}
