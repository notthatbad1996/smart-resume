import { useState, useRef } from "react"
import { useDrag, useDrop } from "react-dnd"
import { useResumeStore } from "@/store/resume-store"
import { cn } from "@/lib/utils"
import { Circle, GripVertical, Plus, Copy, Trash2, type LucideIcon } from "lucide-react"
import { ProgressBar } from "./progress-bar"
import { SECTION_DND } from "./utils"
import type { ResumeSection } from "@/types/resume"

export function SectionRow({
  index,
  title,
  completion,
  hint,
  issueCount,
  hasCritical,
  isActive,
  Icon,
  itemCount,
  onAddItem,
  onDuplicate,
  onDelete,
  onJump,
  children,
}: {
  index: number
  title: string
  completion: number
  hint: string
  issueCount: number
  hasCritical: boolean
  isActive: boolean
  Icon: LucideIcon
  itemCount?: string
  onAddItem?: () => void
  onDuplicate?: () => void
  onDelete?: () => void
  onJump: () => void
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

  const statusColor = completion >= 100 ? "text-sage" : completion > 0 ? "text-accent" : "text-muted-foreground/20"

  return (
    <div ref={ref} className={cn("relative group", isDragging && "opacity-40")}>
      {isOver && dropIndicator && <div className="absolute left-3 right-2 h-px bg-accent z-10" />}

      {isActive && <span className="absolute left-0 top-0 bottom-0 w-[2px] bg-accent rounded-r" />}

      <div className={cn(isActive && "bg-accent/[0.04]", !isActive && "hover:bg-cream")}>
        <div className="flex items-center gap-2 pl-3 pr-2 py-3">
          <span className="flex items-center justify-center shrink-0 cursor-grab active:cursor-grabbing text-muted-foreground/30 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
            <GripVertical className="size-3" />
          </span>

          <Circle className={cn("size-2.5 shrink-0 fill-current", statusColor)} strokeWidth={0} />

          <Icon className={cn("size-3.5 shrink-0", isActive ? "text-accent" : "text-muted-foreground/35")} />

          <button onClick={onJump} className="flex-1 truncate text-left min-w-0" title={hint}>
            <span className={cn("text-sm", isActive ? "font-semibold text-foreground" : "font-medium text-foreground/85")}>{title}</span>
          </button>

          {itemCount && <span className="text-[10px] tabular-nums text-muted-foreground/45 shrink-0">{itemCount}</span>}

          <div className="flex items-center gap-1 shrink-0 justify-end group-hover:hidden">
            {completion > 0 && completion < 100 && (
              <span className="text-[10px] tabular-nums text-accent/60 font-medium">{completion}%</span>
            )}
            {issueCount > 0 && (
              <span className={cn("tabular-nums shrink-0 size-3.5 flex items-center justify-center text-[8px] font-semibold leading-none rounded-sm", hasCritical ? "bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400" : "bg-accent/10 text-accent")}>
                {issueCount}
              </span>
            )}
          </div>

          <div className="hidden group-hover:flex items-center gap-0.5 shrink-0">
            {onAddItem && (
              <span onClick={(e) => { e.stopPropagation(); onAddItem() }} className="size-5 flex items-center justify-center rounded text-muted-foreground/40 hover:text-accent hover:bg-accent/10 cursor-pointer transition-colors">
                <Plus className="size-3" />
              </span>
            )}
            <span onClick={(e) => { e.stopPropagation(); onDuplicate?.() }} className="size-5 flex items-center justify-center rounded text-muted-foreground/40 hover:text-accent hover:bg-accent/10 cursor-pointer transition-colors">
              <Copy className="size-3" />
            </span>
            <span onClick={(e) => { e.stopPropagation(); onDelete?.() }} className="size-5 flex items-center justify-center rounded text-muted-foreground/40 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 cursor-pointer transition-colors">
              <Trash2 className="size-3" />
            </span>
          </div>
        </div>

        <ProgressBar completion={completion} />
      </div>

      {children && <div className="ml-9 pr-3 pb-2 space-y-0.5 border-l border-border/10 pl-3">{children}</div>}
    </div>
  )
}
