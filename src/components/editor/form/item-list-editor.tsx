import { useState, useRef, useCallback } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Plus, ChevronDown } from "lucide-react"
import { toast } from "sonner"
import { useResumeStore } from "@/store/resume-store"
import { useSortableItem, dndType, ItemToolbar } from "../sortable-list"
import { ItemCardHeader } from "../item-card-header"
import { FieldRenderer, type FieldDef } from "./fields"
import { cn } from "@/lib/utils"
import type { ResumeSection } from "@/types/resume"

export interface ItemListConfig<T extends { id: string }> {
  kind: string
  addLabel: string
  itemTitle: (item: T) => { title: string; subtitle?: string; placeholder: string }
  createItem: () => T
  fields: FieldDef[]
}

interface ItemListEditorProps<T extends { id: string }> {
  sectionIndex: number
  config: ItemListConfig<T>
}

export function ItemListEditor<T extends { id: string }>({
  sectionIndex,
  config,
}: ItemListEditorProps<T>) {
  const currentResume = useResumeStore((s) =>
    s.currentId ? s.resumes.find((r) => r.id === s.currentId) ?? null : null,
  )
  const editResume = useResumeStore((s) => s.editResume)

  const section = currentResume?.sections[sectionIndex]
  const items = (section && "items" in section ? section.items : []) as unknown as T[]
  const [collapsedIds, setCollapsedIds] = useState(new Set<string>())

  const updateItems = useCallback(
    (newItems: T[]) => {
      if (!currentResume) return
      const next = [...currentResume.sections]
      const sec = { ...(next[sectionIndex] as Record<string, unknown>), items: newItems }
      next[sectionIndex] = sec as unknown as ResumeSection
      editResume({
        ...currentResume,
        sections: next,
        meta: { ...currentResume.meta, updatedAt: new Date().toISOString() },
      })
    },
    [currentResume, sectionIndex, editResume],
  )

  const updateItem = useCallback(
    (i: number, key: string, value: unknown) => {
      const next = [...items]
      next[i] = { ...next[i], [key]: value }
      updateItems(next)
    },
    [items, updateItems],
  )

  const moveItem = useCallback(
    (from: number, to: number) => {
      if (from === to) return
      const next = [...items]
      const [moved] = next.splice(from, 1)
      next.splice(to, 0, moved)
      updateItems(next)
    },
    [items, updateItems],
  )

  const removeItem = useCallback(
    (i: number, shouldUndoToast = true) => {
      const deleted = items[i]
      const newItems = items.filter((_, j) => j !== i)
      updateItems(newItems)
      if (shouldUndoToast) {
        toast("已删除", {
          action: {
            label: "撤销",
            onClick: () => updateItems([...newItems.slice(0, i), deleted, ...newItems.slice(i)]),
          },
          duration: 5000,
        })
      }
    },
    [items, updateItems],
  )

  const addItem = useCallback(() => {
    const newItem = config.createItem()
    updateItems([...items, newItem])
  }, [items, updateItems, config])

  const dndKey = dndType(`item-${config.kind}-${sectionIndex}`, sectionIndex.toString())

  if (!currentResume || !section) return null

  return (
    <div className="space-y-3">
      {items.map((item, index) => (
          <ItemCard
            key={item.id}
            item={item}
            index={index}
            sectionIndex={sectionIndex}
            config={config}
            isCollapsed={collapsedIds.has(item.id)}
            onToggleCollapse={() => {
              setCollapsedIds((prev) => {
                const next = new Set(prev)
                if (next.has(item.id)) next.delete(item.id)
                else next.add(item.id)
                return next
              })
            }}
            onUpdateItem={(key, value) => updateItem(index, key, value)}
            onMoveUp={index > 0 ? () => moveItem(index, index - 1) : undefined}
            onMoveDown={index < items.length - 1 ? () => moveItem(index, index + 1) : undefined}
            onDelete={() => removeItem(index)}
            dndType={dndKey}
          />
      ))}
      <Button variant="outline" onClick={addItem} className="w-full border-dashed">
        <Plus className="size-3.5" />
        {config.addLabel}
      </Button>
    </div>
  )
}

// ─── ItemCard (component rendered via .map — hooks are stable) ──────────

interface ItemCardProps<T extends { id: string }> {
  item: T
  index: number
  sectionIndex: number
  config: ItemListConfig<T>
  isCollapsed: boolean
  onToggleCollapse: () => void
  onUpdateItem: (key: string, value: unknown) => void
  onMoveUp?: () => void
  onMoveDown?: () => void
  onDelete?: () => void
  dndType: string
}

function ItemCard<T extends { id: string }>({
  item,
  index,
  sectionIndex,
  config,
  isCollapsed,
  onToggleCollapse,
  onUpdateItem,
  onMoveUp,
  onMoveDown,
  onDelete,
  dndType,
}: ItemCardProps<T>) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const { ref: dragRef, isDragging } = useSortableItem({
    index,
    type: dndType,
    onMove: (_from, _to) => {
      // handled by useDrag/useDrop internally
    },
  })

  // compose the drag ref onto the card element
  const setCardRef = useCallback(
    (el: HTMLDivElement | null) => {
      (dragRef as React.MutableRefObject<HTMLDivElement | null>).current = el
      ;(scrollRef as React.MutableRefObject<HTMLDivElement | null>).current = el
    },
    [dragRef],
  )

  const title = config.itemTitle(item)

  return (
    <Card
      ref={setCardRef}
      data-section-index={sectionIndex}
      data-item-index={index}
      className={cn(
        "border-0 shadow-none rounded-none bg-transparent py-0 gap-0 border-b border-border/30 hover:bg-muted/20 transition-colors",
        isDragging && "opacity-40",
      )}
    >
      <CardContent className="p-3 space-y-3">
        <div className="flex items-center justify-between -mb-1 gap-2">
          <div
            className="flex-1 min-w-0 cursor-pointer flex items-center gap-1.5"
            onClick={onToggleCollapse}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault()
                onToggleCollapse()
              }
            }}
          >
            <ChevronDown
              className={cn(
                "size-3 text-muted-foreground/40 shrink-0 transition-transform",
                isCollapsed && "-rotate-90",
              )}
            />
            <ItemCardHeader
              index={index}
              title={title.title}
              subtitle={title.subtitle}
              placeholder={title.placeholder}
            />
          </div>
          <ItemToolbar
            drag
            dragRef={setCardRef as unknown as (el: HTMLElement | null) => void}
            onMoveUp={onMoveUp}
            onMoveDown={onMoveDown}
            onDelete={onDelete}
          />
        </div>

        {!isCollapsed && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {config.fields.map((field) => (
              <FieldRenderer
                key={field.key}
                field={field}
                value={(item as unknown as Record<string, unknown>)[field.key]}
                onChange={(v) => onUpdateItem(field.key, v)}
                target={{ sectionIndex, itemIndex: index }}
              />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
