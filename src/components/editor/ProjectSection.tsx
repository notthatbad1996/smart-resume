import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Plus, Sparkles } from "lucide-react"
import { BulletEditor } from "./BulletEditor"
import { ItemCardHeader } from "./item-card-header"
import { EmptySectionAIDraft } from "./EmptySectionAIDraft"
import { SectionAISuggestions } from "./section-ai-suggestions"
import { TextareaWithAI } from "./textarea-with-ai"
import { useResumeStore } from "@/store/resume-store"
import { ItemToolbar } from "./sortable-list"
import type { Project } from "@/types/resume"

interface ProjectSectionProps {
  items: Project[]
  onChange: (items: Project[]) => void
  onAIRewrite?: (itemIndex: number, bulletIndex: number, rewritten: string) => void
  sectionIndex?: number
}

export function ProjectSection({
  items,
  onChange,
  onAIRewrite,
  sectionIndex,
}: ProjectSectionProps) {
  const resumeId = useResumeStore((s) => s.currentId) ?? undefined

  const updateItem = (i: number, item: Project) => {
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
              <ItemCardHeader
                index={index}
                title={item.name}
                subtitle={item.role}
                placeholder="新项目"
              />
              <ItemToolbar
                onMoveUp={index > 0 ? () => moveItem(index, index - 1) : undefined}
                onMoveDown={index < items.length - 1 ? () => moveItem(index, index + 1) : undefined}
                onDelete={() => onChange(items.filter((_, i) => i !== index))}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-[11px] text-muted-foreground mb-1 block">项目名</Label>
                <Input
                  value={item.name}
                  onChange={(e) => updateItem(index, { ...item, name: e.target.value })}
                  placeholder="电商小程序 / 数据中台"
                />
              </div>
              <div>
                <Label className="text-[11px] text-muted-foreground mb-1 block">担任角色</Label>
                <Input
                  value={item.role ?? ""}
                  onChange={(e) => updateItem(index, { ...item, role: e.target.value })}
                  placeholder="前端负责人 / 独立开发"
                />
              </div>
              <div className="col-span-2">
                <Label className="text-[11px] text-muted-foreground mb-1 block">项目链接</Label>
                <Input
                  value={item.link ?? ""}
                  onChange={(e) => updateItem(index, { ...item, link: e.target.value })}
                  placeholder="https://github.com/..."
                  className="font-mono text-xs"
                />
              </div>
            </div>

            <div>
              <Label className="text-[11px] text-muted-foreground mb-1.5 block">项目描述</Label>
              <TextareaWithAI
                value={item.description ?? ""}
                onChange={(v) => updateItem(index, { ...item, description: v })}
                rows={2}
                placeholder="一句话说明项目目标和你的核心贡献"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <Label className="text-[11px] text-muted-foreground">项目要点</Label>
                {onAIRewrite && (
                  <span className="text-[10px] text-muted-foreground/70">
                    <Sparkles className="inline size-3 text-accent" /> 悬停要点可点 AI 优化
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
                  company={item.name}
                  role={item.role ?? ""}
                  startDate=""
                  endDate=""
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
            { id: crypto.randomUUID(), name: "", role: "", description: "", bullets: [], link: "" },
          ])
        }
        className="w-full border-dashed"
      >
        <Plus className="size-3.5" />
        添加项目
      </Button>
    </div>
  )
}
