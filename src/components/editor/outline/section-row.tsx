import { useState, useRef } from "react"
import { useDrag, useDrop } from "react-dnd"
import { useResumeStore } from "@/store/resume-store"
import { cn } from "@/lib/utils"
import { ChevronRight, Check, Circle, GripVertical, Plus, Copy, Trash2, type LucideIcon } from "lucide-react"
import { ProgressBar } from "./progress-bar"
import { SECTION_DND } from "./utils"
import type { ResumeSection } from "@/types/resume"

export function SectionRow({
  index,
  section,
  completion,
  hint,
  issueCount,
  hasCritical,
  isActive,
  isExpanded,
  showItems,
  Icon,
  status,
  itemCount,
  onAddItem,
  onDuplicate,
  onDelete,
  onToggle,
  children,
}: {
  index: number
  section: ResumeSection
  completion: number
  hint: string
  issueCount: number
  hasCritical: boolean
  isActive: boolean
  isExpanded: boolean
  showItems: boolean
  Icon: LucideIcon
  status: "done" | "empty" | "progress"
  itemCount?: string
  onAddItem?: () => void
  onDuplicate?: () => void
  onDelete?: () => void
  onToggle: () => void
  children: React.ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [dropIndicator, setDropIndicator] = useState<"top" | "bottom" | null>(null)
  const editResume = useResumeStore((s) => s.editResume)
  const resume = useResumeStore((s) => s.resumes.find((r) => r.id === s.currentId))

  const moveSection = (from: number, to: number) => {
    if (!resume || from === to) return
    const next = [...resume.sections]
    const [moved] = next.splice(from, 1)
    next.splice(to, 0, moved)
    editResume({ ...resume, sections: next, meta: { ...resume.meta, updatedAt: new Date().toISOString() } })
  }

  const [{ isDragging }, drag] = useDrag({
    type: SECTION_DND,
    item: { index, type: SECTION_DND },
    collect: (monitor) => ({ isDragging: monitor.isDragging() }),
    end: () => setDropIndicator(null),
  })

  const [{ isOver }, drop] = useDrop({
    accept: SECTION_DND,
    hover: (dragged: { index: number; type: string }, monitor) => {
      if (!ref.current || dragged.index === index) return
      const rect = ref.current.getBoundingClientRect()
      const midY = (rect.bottom - rect.top) / 2
      const client = monitor.getClientOffset()
      if (!client) return
      const hoverY = client.y - rect.top
      if (dragged.index < index && hoverY < midY) { setDropIndicator(null); return }
      if (dragged.index > index && hoverY > midY) { setDropIndicator(null); return }
      setDropIndicator(hoverY < midY ? "top" : "bottom")
      moveSection(dragged.index, index)
      dragged.index = index
    },
    collect: (monitor) => ({ isOver: monitor.isOver() }),
  })

  drag(drop(ref))

  return (
    <div ref={ref} className={cn("relative", isDragging && "opacity-40")}>
      {isOver && dropIndicator && <div className="absolute left-3 right-2 h-px bg-accent z-10" />}
      <button
        onClick={onToggle}
        className={cn(
          "relative w-full flex items-center gap-1.5 pl-1 pr-2 py-2 text-left text-sm transition-colors duration-150 group",
          isActive && "bg-accent/[0.07]",
          !isActive && "hover:bg-cream",
          hasCritical && "bg-destructive/[0.04] hover:bg-destructive/[0.08]",
        )}
        title={hint}
      >
        {isActive && <span className="absolute left-0 top-1 bottom-0 w-[3px] bg-accent rounded-r-full" />}

        <span className="flex items-center justify-center size-6 shrink-0 cursor-grab active:cursor-grabbing text-border/40 hover:text-muted-foreground/60 group-hover:bg-accent/[0.06] rounded transition-colors">
          <GripVertical className="size-3" />
        </span>

        {showItems ? (
          <ChevronRight className={cn("size-3 shrink-0 text-muted-foreground/30 transition-transform duration-150", isExpanded && "rotate-90 text-accent/70")} />
        ) : (
          <div className={cn("size-3 shrink-0 rounded-full", status === "done" && "text-sage", status === "empty" && "text-muted-foreground/20", status === "progress" && "text-accent")}>
            {status === "done" ? <Check className="size-3" strokeWidth={2.5} /> : <Circle className={cn("size-3", status === "progress" && "fill-current/60")} />}
          </div>
        )}

        <Icon className={cn("size-3.5 shrink-0", isActive ? "text-accent" : "text-muted-foreground/35")} />

        <span className={cn("flex-1 truncate min-w-0 text-xs", isActive ? "text-foreground font-medium" : "text-foreground/70")}>
          {section.title}
        </span>

        {itemCount && <span className="text-[10px] tabular-nums text-muted-foreground/30 shrink-0">{itemCount}</span>}

        <div className="flex items-center gap-1 shrink-0 min-w-[48px] justify-end">
          <div className="flex items-center gap-1 group-hover:opacity-0 transition-opacity duration-150">
            {completion >= 100 ? (
              <Check className="size-2.5 text-sage/60 shrink-0" strokeWidth={2.5} />
            ) : completion > 0 ? (
              <span className="text-[10px] tabular-nums text-muted-foreground/35 shrink-0 font-medium">{completion}%</span>
            ) : null}
            {issueCount > 0 && (
              <span className={cn(
                "tabular-nums shrink-0 size-4 flex items-center justify-center rounded-sm text-[9px] font-semibold leading-none",
                hasCritical ? "bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400" : "bg-accent/10 text-accent",
              )}>
                {issueCount}
              </span>
            )}
          </div>
          <div className="flex items-center gap-px opacity-0 group-hover:opacity-100 transition-opacity duration-150">
            {showItems && (
              <button onClick={(e) => { e.stopPropagation(); onAddItem?.() }}
                className="size-5 flex items-center justify-center rounded-sm text-muted-foreground/40 hover:text-accent hover:bg-accent/10">
                <Plus className="size-3" />
              </button>
            )}
            <button onClick={(e) => { e.stopPropagation(); onDuplicate?.() }}
              className="size-5 flex items-center justify-center rounded-sm text-muted-foreground/40 hover:text-accent hover:bg-accent/10">
              <Copy className="size-3" />
            </button>
            <button onClick={(e) => { e.stopPropagation(); onDelete?.() }}
              className="size-5 flex items-center justify-center rounded-sm text-muted-foreground/40 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20">
              <Trash2 className="size-3" />
            </button>
          </div>
        </div>

        <ProgressBar completion={completion} />
      </button>
      {children}
    </div>
  )
}
