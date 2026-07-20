import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { MonthPicker } from "@/components/ui/date-picker"
import { Plus } from "lucide-react"
import { BulletEditor } from "./BulletEditor"
import { ItemCardHeader } from "./item-card-header"
import { SectionAISuggestions } from "./section-ai-suggestions"
import { ItemToolbar } from "./sortable-list"
import type { Education } from "@/types/resume"

interface EducationSectionProps {
  items: Education[]
  onChange: (items: Education[]) => void
  sectionIndex?: number
}

export function EducationSection({ items, onChange, sectionIndex }: EducationSectionProps) {
  const updateItem = (i: number, item: Education) => {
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
                title={item.school}
                subtitle={item.major ? `${item.degree || ""} · ${item.major}`.trim() : item.degree}
                placeholder="新教育经历"
              />
              <ItemToolbar
                onMoveUp={index > 0 ? () => moveItem(index, index - 1) : undefined}
                onMoveDown={index < items.length - 1 ? () => moveItem(index, index + 1) : undefined}
                onDelete={() => onChange(items.filter((_, i) => i !== index))}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-[11px] text-muted-foreground mb-1 block">学校</Label>
                <Input
                  value={item.school}
                  onChange={(e) => updateItem(index, { ...item, school: e.target.value })}
                  placeholder="清华大学"
                />
              </div>
              <div>
                <Label className="text-[11px] text-muted-foreground mb-1 block">专业</Label>
                <Input
                  value={item.major}
                  onChange={(e) => updateItem(index, { ...item, major: e.target.value })}
                  placeholder="计算机科学与技术"
                />
              </div>
              <div>
                <Label className="text-[11px] text-muted-foreground mb-1 block">学位</Label>
                <Input
                  value={item.degree}
                  onChange={(e) => updateItem(index, { ...item, degree: e.target.value })}
                  placeholder="本科 / 硕士"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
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
            </div>

            <div>
              <Label className="text-[11px] text-muted-foreground mb-1.5 block">亮点</Label>
              <BulletEditor
                bullets={item.highlights}
                onChange={(highlights) => updateItem(index, { ...item, highlights })}
              />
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
              school: "",
              major: "",
              degree: "",
              startDate: "",
              endDate: "",
              highlights: [],
            },
          ])
        }
        className="w-full border-dashed"
      >
        <Plus className="size-3.5" />
        添加教育经历
      </Button>
    </div>
  )
}
