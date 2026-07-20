import type { CustomItem } from "@/types/resume"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { TextareaWithAI } from "./textarea-with-ai"
import { Button } from "@/components/ui/button"
import { Plus, ChevronUp, ChevronDown, Trash2 } from "lucide-react"

interface CustomSectionProps {
  title: string
  items: CustomItem[]
  onTitleChange: (title: string) => void
  onChange: (items: CustomItem[]) => void
}

export function CustomSection({ title, items = [], onTitleChange, onChange }: CustomSectionProps) {
  const updateItem = (index: number, item: CustomItem) => {
    const next = [...items]
    next[index] = item
    onChange(next)
  }

  const moveItem = (from: number, to: number) => {
    if (from === to) return
    const next = [...items]
    const [moved] = next.splice(from, 1)
    next.splice(to, 0, moved)
    onChange(next)
  }

  const addItem = () => {
    onChange([...items, { id: crypto.randomUUID(), content: "" }])
  }

  const removeItem = (index: number) => {
    onChange(items.filter((_, i) => i !== index))
  }

  return (
    <div className="space-y-4">
      <div>
        <Label className="text-[11px] text-muted-foreground mb-1.5 block">
          模块名称
        </Label>
        <Input
          type="text"
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          placeholder="自定义模块名称"
        />
      </div>

      <div className="space-y-3">
        {items.map((item, i) => (
          <div
            key={item.id}
            className="rounded-lg border border-border/70 bg-secondary/20 p-3 space-y-3"
            data-item-index={i}
          >
            <div className="flex items-center justify-end gap-0.5">
              {items.length > 1 && i > 0 && (
                <Button variant="ghost" size="icon-xs" onClick={() => moveItem(i, i - 1)}>
                  <ChevronUp className="size-3" />
                </Button>
              )}
              {items.length > 1 && i < items.length - 1 && (
                <Button variant="ghost" size="icon-xs" onClick={() => moveItem(i, i + 1)}>
                  <ChevronDown className="size-3" />
                </Button>
              )}
              <Button variant="ghost" size="icon-xs" onClick={() => removeItem(i)} className="text-muted-foreground hover:text-destructive">
                <Trash2 className="size-3" />
              </Button>
            </div>
            <TextareaWithAI
              value={item.content}
              onChange={(content) => updateItem(i, { ...item, content })}
              rows={4}
              placeholder="输入条目内容..."
              className="text-sm leading-relaxed"
            />
          </div>
        ))}
      </div>

      <Button
        variant="outline"
        size="sm"
        onClick={addItem}
        className="w-full gap-1.5 text-xs h-8"
      >
        <Plus className="size-3" />
        添加条目
      </Button>
    </div>
  )
}
