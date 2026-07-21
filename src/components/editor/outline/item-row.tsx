import { useRef } from "react"
import { useDrag, useDrop } from "react-dnd"
import { useResumeStore } from "@/store/resume-store"
import { cn } from "@/lib/utils"
import { X, type LucideIcon } from "lucide-react"
import { ITEM_DND_PREFIX } from "./utils"
import type { ResumeSection } from "@/types/resume"

export function ItemRow({
  sectionIndex,
  itemIndex,
  label,
  meta,
  sublabel,
  Icon,
  onClick,
  onDelete,
}: {
  sectionIndex: number
  itemIndex: number
  label: string
  meta?: string
  sublabel?: string
  Icon: LucideIcon
  onClick: () => void
  onDelete?: () => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const editResume = useResumeStore((s) => s.editResume)
  const resume = useResumeStore((s) => s.resumes.find((r) => r.id === s.currentId))

  const dndType = `${ITEM_DND_PREFIX}${sectionIndex}`

  const moveItem = (from: number, to: number) => {
    if (!resume || from === to) return
    const section = resume.sections[sectionIndex]
    if (!("items" in section)) return
    const items = [...section.items]
    const [moved] = items.splice(from, 1)
    items.splice(to, 0, moved)
    const nextSections = [...resume.sections]
    nextSections[sectionIndex] = { ...section, items } as ResumeSection
    editResume({ ...resume, sections: nextSections, meta: { ...resume.meta, updatedAt: new Date().toISOString() } })
  }

  const [{ isDragging }, drag] = useDrag({
    type: dndType,
    item: { index: itemIndex, type: dndType },
    collect: (monitor) => ({ isDragging: monitor.isDragging() }),
  })

  const [, drop] = useDrop({
    accept: dndType,
    hover: (dragged: { index: number; type: string }, monitor) => {
      if (!ref.current || dragged.index === itemIndex) return
      const rect = ref.current.getBoundingClientRect()
      const midY = (rect.bottom - rect.top) / 2
      const client = monitor.getClientOffset()
      if (!client) return
      const hoverY = client.y - rect.top
      if (dragged.index < itemIndex && hoverY < midY) return
      if (dragged.index > itemIndex && hoverY > midY) return
      moveItem(dragged.index, itemIndex)
      dragged.index = itemIndex
    },
  })

  drag(drop(ref))

  return (
    <div ref={ref} className={cn("transition-all duration-100", isDragging && "opacity-40")}>
      <button
        onClick={onClick}
        className="w-full flex items-center gap-2.5 px-3 py-2.5 text-sm text-left text-muted-foreground/60 hover:text-foreground rounded-lg border bg-card border-border/40 hover:border-border/60 hover:shadow-sm transition-all duration-100 group"
      >
          <Icon className="size-4 shrink-0 text-muted-foreground/30 group-hover:text-accent/60 transition-colors" />
          <span className="flex-1 truncate font-medium">{label}</span>
        {meta && <span className="text-[10px] tabular-nums text-muted-foreground/35 truncate max-w-[100px] shrink-0">{meta}</span>}
        {sublabel && <span className="text-[10px] text-muted-foreground/35 truncate max-w-[90px]">{sublabel}</span>}
        <button
          onClick={(e) => { e.stopPropagation(); onDelete?.() }}
          className="opacity-0 group-hover:opacity-100 size-4 flex items-center justify-center rounded-sm text-muted-foreground/30 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors shrink-0"
        >
          <X className="size-2.5" />
        </button>
      </button>
    </div>
  )
}
