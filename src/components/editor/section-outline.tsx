import { useMemo, useState, useRef, useEffect } from "react"
import { useDrag, useDrop } from "react-dnd"
import { useResumeStore } from "@/store/resume-store"
import { useAIAuditStore } from "@/store/ai-audit-store"
import { getSectionCompletion, getSectionHint, calculateHealthScore } from "@/lib/resume-scoring"
import { formatDistanceToNow } from "date-fns"
import { zhCN } from "date-fns/locale"
import { cn } from "@/lib/utils"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Check,
  Circle,
  FileText,
  Sparkles,
  ChevronRight,
  Briefcase,
  GraduationCap,
  Code2,
  Award,
  Building2,
  School,
  Wrench,
  GripVertical,
  Plus,
  Copy,
  Trash2,
  X,
  type LucideIcon,
} from "lucide-react"
import type { ResumeSection, Resume } from "@/types/resume"

/* ───────── DnD types ───────── */

const SECTION_DND = "outline-section"
const ITEM_DND_PREFIX = "outline-item-"

/* ───────── 常量 ───────── */

const SECTION_KIND_ICON: Record<string, LucideIcon> = {
  basic: FileText,
  experience: Briefcase,
  project: Code2,
  education: GraduationCap,
  skill: Award,
  custom: FileText,
}

const ITEM_ICON: Record<string, LucideIcon> = {
  experience: Building2,
  project: Code2,
  education: School,
  skill: Wrench,
}

/* ───────── 工具函数 ───────── */

function getItemLabel(
  sectionKind: string,
  item: Record<string, unknown>,
): { label: string; sublabel?: string } {
  if (sectionKind === "experience") {
    const company = (item.company as string) || ""
    const role = (item.role as string) || ""
    return {
      label: company || role || "未命名经历",
      sublabel: company && role ? role : undefined,
    }
  }
  if (sectionKind === "education") {
    const school = (item.school as string) || ""
    const major = (item.major as string) || ""
    return {
      label: school || "未命名学校",
      sublabel: major || undefined,
    }
  }
  if (sectionKind === "project") {
    return { label: (item.name as string) || "未命名项目" }
  }
  if (sectionKind === "skill") {
    const cat = (item.category as string) || ""
    const skillCount = ((item.items as string[]) || []).filter(Boolean).length
    return {
      label: cat || "未命名分类",
      sublabel: skillCount > 0 ? `${skillCount} 项` : undefined,
    }
  }
  return { label: "" }
}

function hasItems(section: unknown): boolean {
  const sec = section as { kind: string; items?: unknown[] }
  return (
    (sec.kind === "experience" || sec.kind === "project" || sec.kind === "education" || sec.kind === "skill") &&
    !!sec.items &&
    sec.items.length > 0
  )
}

function confirmThenDelete(msg: string, fn: () => void) {
  if (window.confirm(msg)) fn()
}

function scrollTo(el: Element | null) {
  if (!(el instanceof HTMLElement)) return
  el.scrollIntoView({ behavior: "instant", block: "start" })
  el.classList.add("ring-2", "ring-accent/50", "ring-offset-2", "ring-offset-background", "transition-all", "duration-300")
  setTimeout(() => {
    el.classList.remove("ring-2", "ring-accent/50", "ring-offset-2", "ring-offset-background")
  }, 1400)
}

function createBlankItem(kind: string): Record<string, unknown> {
  const id = crypto.randomUUID()
  switch (kind) {
    case "experience": return { id, company: "", role: "", startDate: "", endDate: "", bullets: [] }
    case "education": return { id, school: "", major: "", degree: "", startDate: "", endDate: "", highlights: [] }
    case "project": return { id, name: "", role: "", description: "", bullets: [], link: "" }
    case "skill": return { id, category: "", items: [] }
    default: return { id, content: "" }
  }
}

function SectionProgressBar({ completion }: { completion: number }) {
  const color =
    completion < 20 ? "bg-red-400/60" :
    completion < 60 ? "bg-amber-400/60" :
    "bg-emerald-400/60"
  return (
    <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-border/10 rounded-full overflow-hidden">
      <div
        className={`h-full rounded-full transition-all duration-500 ${color}`}
        style={{ width: `${completion}%` }}
      />
    </div>
  )
}

/* ───────── SectionDraggableRow ───────── */

function SectionDraggableRow({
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
  onToggle,
  onJump: _onJump,
  itemCount,
  onAddItem,
  onDuplicate,
  onDelete,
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
  onToggle: () => void
  onJump: () => void
  itemCount?: string
  onAddItem?: () => void
  onDuplicate?: () => void
  onDelete?: () => void
  children: React.ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [dropIndicator, setDropIndicator] = useState<"top" | "bottom" | null>(null)
  const editResume = useResumeStore((s) => s.editResume)
  const resume = useResumeStore((s) =>
    s.resumes.find((r) => r.id === s.currentId),
  )

  const moveSection = (from: number, to: number) => {
    if (!resume || from === to) return
    const next = [...resume.sections]
    const [moved] = next.splice(from, 1)
    next.splice(to, 0, moved)
    editResume({
      ...resume,
      sections: next,
      meta: { ...resume.meta, updatedAt: new Date().toISOString() },
    })
  }

  const [{ isDragging }, drag] = useDrag({
    type: SECTION_DND,
    item: { index, type: SECTION_DND },
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
    end: () => setDropIndicator(null),
  })

  const [{ isOver }, drop] = useDrop({
    accept: SECTION_DND,
    hover: (dragged: { index: number; type: string }, monitor) => {
      if (!ref.current) return
      if (dragged.index === index) return
      const rect = ref.current.getBoundingClientRect()
      const midY = (rect.bottom - rect.top) / 2
      const client = monitor.getClientOffset()
      if (!client) return
      const hoverY = client.y - rect.top
      if (dragged.index < index && hoverY < midY) {
        setDropIndicator(null)
        return
      }
      if (dragged.index > index && hoverY > midY) {
        setDropIndicator(null)
        return
      }
      setDropIndicator(hoverY < midY ? "top" : "bottom")
      moveSection(dragged.index, index)
      dragged.index = index
    },
    collect: (monitor) => ({
      isOver: monitor.isOver(),
    }),
  })

  drag(drop(ref))

  return (
    <div
      ref={ref}
      className={cn(
        "relative rounded-md transition-all",
        isDragging && "opacity-40",
      )}
    >
      {/* 拖拽指示线 */}
      {isOver && dropIndicator === "top" && (
        <div className="absolute -top-0.5 left-6 right-2 h-0.5 bg-accent/70 rounded-full z-10" />
      )}
      {isOver && dropIndicator === "bottom" && (
        <div className="absolute -bottom-0.5 left-6 right-2 h-0.5 bg-accent/70 rounded-full z-10" />
      )}
      {/* 板块标题行 */}
      <div className="flex items-center gap-0.5">
        <span
          className="inline-flex items-center justify-center size-6 shrink-0 cursor-grab active:cursor-grabbing text-muted-foreground/20 hover:text-muted-foreground/50 transition-colors"
          title="拖拽排序"
        >
          <GripVertical className="size-3" />
        </span>
        <button
          onClick={onToggle}
          className={cn(
            "relative overflow-hidden flex-1 flex items-center gap-2 px-2 py-2 rounded-md text-left text-sm transition-all duration-150 group min-w-0",
            isActive
              ? "bg-accent/8 shadow-sm"
              : "hover:bg-secondary/80",
            hasCritical && "bg-destructive/4 hover:bg-destructive/8",
          )}
          title={hint}
        >
          {isActive && (
            <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 rounded-full bg-accent" />
          )}

          {showItems ? (
            <ChevronRight
              className={cn(
                "size-3.5 shrink-0 text-muted-foreground/40 transition-transform duration-200",
                isExpanded && "rotate-90",
              )}
            />
          ) : (
            <div className={cn(
              "size-3.5 shrink-0 rounded-full flex items-center justify-center",
              status === "done" && "text-success",
              status === "empty" && "text-muted-foreground/25",
              status === "progress" && "text-accent",
            )}>
              {status === "done" ? (
                <Check className="size-3" strokeWidth={3} />
              ) : (
                <Circle className={cn("size-3", status === "progress" && "fill-current")} />
              )}
            </div>
          )}

          <Icon className="size-3.5 shrink-0 text-muted-foreground/40" />

          <span className={cn(
            "flex-1 truncate min-w-0",
            isActive ? "text-foreground font-medium" : "text-foreground/80",
          )}>
            {section.title}
          </span>

          {itemCount !== undefined && (
            <span className="text-[10px] text-muted-foreground/50 shrink-0 mr-1">
              {itemCount}
            </span>
          )}

          {completion >= 100 ? (
            <Check className="size-3 text-success/70 shrink-0" strokeWidth={2.5} />
          ) : (
            <span
              className={cn(
                "font-mono tabular-nums shrink-0",
                completion === 0
                  ? "text-muted-foreground/30"
                  : "text-accent/80 font-medium",
              )}
            >
              {completion}%
            </span>
          )}

          {issueCount > 0 && (
            <span className={cn(
              "font-mono font-semibold shrink-0 flex items-center justify-center min-w-[18px] h-[18px] rounded text-[10px] leading-none px-1",
              hasCritical ? "bg-destructive/12 text-destructive" : "bg-accent/12 text-accent",
            )}>
              {issueCount}
            </span>
          )}

          {/* hover 操作区 */}
          <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity duration-150 pointer-events-none" style={{ transitionDelay: '200ms' }}>
            {showItems && (
              <button
                onClick={(e) => { e.stopPropagation(); onAddItem?.() }}
                className="pointer-events-auto size-5 rounded-sm hover:bg-accent/20 flex items-center justify-center text-muted-foreground/40 hover:text-accent transition-colors"
                title="添加条目"
              >
                <Plus className="size-3" />
              </button>
            )}
            <button
              onClick={(e) => { e.stopPropagation(); onDuplicate?.() }}
              className="pointer-events-auto size-5 rounded-sm hover:bg-accent/20 flex items-center justify-center text-muted-foreground/40 hover:text-accent transition-colors"
              title="复制板块"
            >
              <Copy className="size-3" />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); onDelete?.() }}
              className="pointer-events-auto size-5 rounded-sm hover:bg-destructive/20 flex items-center justify-center text-muted-foreground/40 hover:text-destructive transition-colors"
              title="删除板块"
            >
              <Trash2 className="size-3" />
            </button>
          </div>

          <SectionProgressBar completion={completion} />
        </button>
      </div>

      {/* 子条目列表 */}
      {children}
    </div>
  )
}

/* ───────── ItemDraggableRow ───────── */

function ItemDraggableRow({
  sectionIndex,
  itemIndex,
  kind: _kind,
  label,
  sublabel,
  meta,
  Icon,
  onClick,
  onDelete,
}: {
  sectionIndex: number
  itemIndex: number
  kind: string
  label: string
  sublabel?: string
  meta?: string
  Icon: LucideIcon
  onClick: () => void
  onDelete?: () => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const editResume = useResumeStore((s) => s.editResume)
  const resume = useResumeStore((s) =>
    s.resumes.find((r) => r.id === s.currentId),
  )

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
    editResume({
      ...resume,
      sections: nextSections,
      meta: { ...resume.meta, updatedAt: new Date().toISOString() },
    })
  }

  const [{ isDragging }, drag] = useDrag({
    type: dndType,
    item: { index: itemIndex, type: dndType },
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
  })

  const [, drop] = useDrop({
    accept: dndType,
    hover: (dragged: { index: number; type: string }, monitor) => {
      if (!ref.current) return
      if (dragged.index === itemIndex) return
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
    <div
      ref={ref}
      className={cn(
        "transition-all rounded-md",
        isDragging && "opacity-40",
      )}
    >
      <button
        onClick={onClick}
        className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-xs text-left text-muted-foreground/70 hover:text-foreground hover:bg-secondary/60 transition-colors group"
      >
          <Icon className="size-3 shrink-0 text-muted-foreground/40 group-hover:text-muted-foreground/60" />
          <span className="flex-1 truncate">{label}</span>
          {meta && (
            <span className="text-[10px] text-muted-foreground/40 truncate max-w-[100px] shrink-0">
              {meta}
            </span>
          )}
          {sublabel && (
            <span className="text-[10px] text-muted-foreground/50 truncate max-w-[90px]">
              {sublabel}
            </span>
          )}
          <button
            onClick={(e) => { e.stopPropagation(); onDelete?.() }}
            className="opacity-0 group-hover:opacity-100 size-4 rounded-sm hover:bg-destructive/20 flex items-center justify-center text-muted-foreground/30 hover:text-destructive transition-all shrink-0"
            title="删除"
          >
            <X className="size-2.5" />
          </button>
        </button>
    </div>
  )
}

/* ───────── 主组件 ───────── */

export function SectionOutline() {
  const resume = useResumeStore((s) =>
    s.resumes.find((r) => r.id === s.currentId) ?? null,
  )
  const auditIssues = useAIAuditStore((s) => s.issues)
  const editResume = useResumeStore((s) => s.editResume)

  const sections = resume?.sections ?? []
  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  const [expandedItems, setExpandedItems] = useState<Set<number>>(new Set(
    sections.map((_, i) => i),
  ))

  const lockRef = useRef(false)
  const lockTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const toggleItems = (sectionIndex: number) => {
    setExpandedItems((prev) => {
      const next = new Set(prev)
      if (next.has(sectionIndex)) next.delete(sectionIndex)
      else next.add(sectionIndex)
      return next
    })
  }

  const jumpTo = (sectionIndex: number) => {
    setActiveIndex(sectionIndex)
    lockRef.current = true
    if (lockTimerRef.current) clearTimeout(lockTimerRef.current)
    lockTimerRef.current = setTimeout(() => { lockRef.current = false }, 1500)
    scrollTo(document.querySelector(`[data-section-index="${sectionIndex}"]`))
  }

  const jumpToItem = (sectionIndex: number, itemIndex: number) => {
    setActiveIndex(sectionIndex)
    lockRef.current = true
    if (lockTimerRef.current) clearTimeout(lockTimerRef.current)
    lockTimerRef.current = setTimeout(() => { lockRef.current = false }, 1500)
    scrollTo(
      document.querySelector(
        `[data-section-index="${sectionIndex}"] [data-item-index="${itemIndex}"]`,
      ),
    )
  }

  const addItem = (section: ResumeSection, index: number) => {
    if (!resume || !('items' in section)) return
    const blank = createBlankItem(section.kind)
    const items = [...section.items, blank]
    const nextSections = [...resume.sections]
    nextSections[index] = { ...section, items } as ResumeSection
    editResume({ ...resume, sections: nextSections, meta: { ...resume.meta, updatedAt: new Date().toISOString() } })
  }

  const duplicateSection = (index: number) => {
    if (!resume) return
    const section = resume.sections[index]
    const copy = JSON.parse(JSON.stringify(section)) as ResumeSection
    copy.id = crypto.randomUUID()
    if ('items' in copy) {
      copy.items = copy.items.map((item: { id: string }) => ({ ...item, id: crypto.randomUUID() }))
    }
    const nextSections = [...resume.sections]
    nextSections.splice(index + 1, 0, copy)
    editResume({ ...resume, sections: nextSections, meta: { ...resume.meta, updatedAt: new Date().toISOString() } })
  }

  const deleteSection = (index: number) => {
    if (!resume || resume.sections.length <= 1) return
    const nextSections = resume.sections.filter((_, i) => i !== index)
    editResume({ ...resume, sections: nextSections, meta: { ...resume.meta, updatedAt: new Date().toISOString() } })
  }

  const deleteItem = (sectionIndex: number, itemIndex: number) => {
    if (!resume) return
    const section = resume.sections[sectionIndex]
    if (!('items' in section)) return
    const items = section.items.filter((_, i) => i !== itemIndex)
    const nextSections = [...resume.sections]
    nextSections[sectionIndex] = { ...section, items } as ResumeSection
    editResume({ ...resume, sections: nextSections, meta: { ...resume.meta, updatedAt: new Date().toISOString() } })
  }

  // 确保 sections 变化后更新展开状态
  const sectionIndices = useMemo(() => sections.map((_, i) => i), [sections])

  const sectionElements = useMemo(() => {
    return document.querySelectorAll('[data-section-index]')
  }, [sections])

  useEffect(() => {
    if (sectionElements.length === 0) return

    const entriesMap = new Map<Element, number>()
    sectionElements.forEach((el, i) => entriesMap.set(el, i))

    const observer = new IntersectionObserver(
      (entries) => {
        if (lockRef.current) return
        let maxRatio = 0
        let maxIdx = activeIndex ?? 0
        for (const entry of entries) {
          const idx = entriesMap.get(entry.target)
          if (idx === undefined) continue
          if (entry.intersectionRatio > maxRatio) {
            maxRatio = entry.intersectionRatio
            maxIdx = idx
          }
        }
        if (maxRatio > 0) {
          setActiveIndex(maxIdx)
        }
      },
      {
        rootMargin: "-80px 0px -40% 0px",
        threshold: [0, 0.1, 0.25, 0.5, 0.75, 1],
      },
    )

    sectionElements.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [sectionElements])

  const lastAuditedAt = useAIAuditStore((s) => s.lastAuditedAt)
  const timeAgo = lastAuditedAt
    ? formatDistanceToNow(lastAuditedAt, { addSuffix: true, locale: zhCN })
    : null

  const runAudit = useAIAuditStore((s) => s.runAudit)
  const runAuditHandler = () => {
    if (resume) runAudit(resume, { force: true })
  }

  if (!resume) return null

  return (
    <div className="h-full flex flex-col bg-secondary/15 select-none text-xs">
      {/* ═══ 基本信息概要 ═══ */}
      <BasicInfoCard sections={sections} resume={resume} />

      {/* ═══ 导航区域 ═══ */}
      <ScrollArea className="flex-1">
        <div className="py-2">
          {sectionIndices.length > 0 && (
            <>
              {/* 全部展开/收起 */}
              {sectionIndices.filter((i) => hasItems(sections[i])).length >= 2 && (
                <div className="flex items-center justify-end px-3 py-1">
                  <button
                    onClick={() => {
                      const allExpanded = sectionIndices.every(
                        (i) => !hasItems(sections[i]) || expandedItems.has(i),
                      )
                      if (allExpanded) {
                        setExpandedItems(new Set())
                      } else {
                        setExpandedItems(new Set(sectionIndices.filter((i) => hasItems(sections[i]))))
                      }
                    }}
                    className="text-[10px] text-muted-foreground/40 hover:text-accent transition-colors"
                  >
                    {sectionIndices.every((i) => !hasItems(sections[i]) || expandedItems.has(i)) ? "全部收起" : "全部展开"}
                  </button>
                </div>
              )}
              <ul className="space-y-0.5 px-1.5" role="listbox" aria-label="板块列表">
              {sectionIndices.map((index) => {
                const section = sections[index]
                const completion = getSectionCompletion(resume!, index)
                const hint = getSectionHint(resume!, index)
                const issueCount = auditIssues.filter(
                  (iss) => iss.sectionId === sections[index]?.id,
                ).length
                const hasCritical = auditIssues.some(
                  (iss) => iss.sectionId === sections[index]?.id && iss.type === "critical",
                )
                const Icon = SECTION_KIND_ICON[section.kind] ?? FileText
                const isActive = activeIndex === index

                const status = completion >= 100 ? "done" : completion === 0 ? "empty" : "progress"
                const showItems = hasItems(section)
                const itemCount = section.kind !== "basic"
                  ? `${(section as { items: unknown[] }).items?.length ?? 0}段`
                  : undefined
                const isExpanded = expandedItems.has(index)

                return (
                  <li key={`${section.kind}-${index}`} role="option" aria-selected={isActive}>
                    <SectionDraggableRow
                      index={index}
                      section={section}
                      completion={completion}
                      hint={hint}
                      issueCount={issueCount}
                      hasCritical={hasCritical}
                      isActive={isActive}
                      isExpanded={isExpanded}
                      showItems={showItems}
                      Icon={Icon}
                      status={status}
                      onToggle={() => {
                        if (showItems) toggleItems(index)
                        else jumpTo(index)
                      }}
                      onJump={() => jumpTo(index)}
                      itemCount={itemCount}
                      onAddItem={showItems ? () => addItem(section, index) : undefined}
                      onDuplicate={() => duplicateSection(index)}
                      onDelete={() => confirmThenDelete(`确定删除"${section.title}"？`, () => deleteSection(index))}
                    >
                      {/* 子条目列表 */}
                      {showItems && (
                        <div className={cn(
                          "overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]",
                          isExpanded ? "max-h-[2000px] opacity-100" : "max-h-0 opacity-0",
                        )}>
                          <ul className="ml-7 space-y-0.5 mt-0.5 mb-0.5 border-l-2 border-border/25 pl-2">
                            {(section as { items: Record<string, unknown>[] }).items.map((item, itemIdx) => {
                              const { label, sublabel } = getItemLabel(section.kind, item)
                              const ItemIcon = ITEM_ICON[section.kind] ?? FileText
                              const meta = section.kind === "experience"
                                ? `${(item as { startDate?: string; endDate?: string }).startDate ?? ""} - ${(item as { endDate?: string }).endDate || "至今"}`
                                : section.kind === "education"
                                ? `${(item as { startDate?: string; endDate?: string }).startDate ?? ""} - ${(item as { endDate?: string }).endDate || "至今"}`
                                : section.kind === "project"
                                ? `${(item as { bullets?: string[] }).bullets?.length ?? 0} 项要点`
                                : section.kind === "skill"
                                ? `${(item as { items?: string[] }).items?.filter(Boolean).length ?? 0} 项`
                                : undefined
                              return (
                                <li key={itemIdx}>
                                  <ItemDraggableRow
                                    sectionIndex={index}
                                    itemIndex={itemIdx}
                                    kind={section.kind}
                                    label={label}
                                    sublabel={sublabel}
                                    meta={meta}
                                    Icon={ItemIcon}
                                    onClick={() => jumpToItem(index, itemIdx)}
                                    onDelete={() => confirmThenDelete(`确定删除此条目？`, () => deleteItem(index, itemIdx))}
                                  />
                                </li>
                              )
                            })}
                          </ul>
                        </div>
                      )}
                    </SectionDraggableRow>
                  </li>
                )
              })}
            </ul>
            </>
          )}

        </div>
      </ScrollArea>

      {/* AI 教练入口 - 固定在底部 */}
      {sectionIndices.length > 0 && (
        <div className="shrink-0 px-3 pb-3 pt-1">
          <div className="rounded-lg bg-gradient-to-br from-accent/6 to-transparent border border-accent/12 px-3 py-2.5">
            <div className="flex items-start gap-2">
              <div className="size-6 rounded-md bg-accent/10 flex items-center justify-center shrink-0 mt-0.5">
                <Sparkles className="size-3.5 text-accent" />
              </div>
              <div className="text-xs text-foreground/70 leading-relaxed">
                <span className="font-semibold text-foreground/85">AI 教练</span>
                <br />
                可对整份简历进行深度分析、针对性改写与优化建议。
                {lastAuditedAt && (
                  <span className="block text-[10px] text-muted-foreground/40 mt-0.5">
                    {timeAgo}体检
                  </span>
                )}
                <button
                  onClick={(e) => { e.stopPropagation(); runAuditHandler() }}
                  className="mt-1.5 text-[10px] text-accent/60 hover:text-accent transition-colors"
                >
                  立即体检
                </button>
                <span className="block mt-1 text-accent/80 font-medium">⌘. 打开</span>
              </div>
            </div>
          </div>
        </div>
      )}
      
    </div>
  )
}

/* ───────── 基本信息卡片 ───────── */

function BasicInfoCard({ sections, resume }: { sections: readonly ResumeSection[]; resume: Resume | null }) {
  const basic = sections.find((s) => s.kind === "basic")
  const filledCount = [fields.email, fields.phone, fields.location].filter(Boolean).length
  const [collapsed, setCollapsed] = useState(filledCount < 2)
  if (!basic || basic.kind !== "basic") return null
  const { fields } = basic
  const hasAny = fields.name || fields.title || fields.email || fields.phone || fields.location
  if (!hasAny) return null

  const health = resume ? calculateHealthScore(resume) : 0

  return (
    <div className="border-b border-border/25 bg-background/20">
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="w-full flex items-center justify-between px-3 py-2 hover:bg-secondary/40 transition-colors"
      >
        <div className="flex items-center gap-2 min-w-0">
          {fields.name && (
            <span className="size-6 rounded-full bg-accent/10 text-accent flex items-center justify-center text-xs font-semibold shrink-0">
              {fields.name.charAt(0)}
            </span>
          )}
          <div className="min-w-0 text-left">
            {fields.name && (
              <div className="text-xs font-medium text-foreground truncate">{fields.name}</div>
            )}
            {fields.title && (
              <div className="text-[10px] text-muted-foreground truncate">{fields.title}</div>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {/* 健康评分微条 */}
          <div className="w-12 h-1.5 bg-border/20 rounded-full overflow-hidden">
            <div
              className={cn(
                "h-full rounded-full transition-all duration-500",
                health >= 80 ? "bg-emerald-400" : health >= 50 ? "bg-amber-400" : "bg-red-400",
              )}
              style={{ width: `${health}%` }}
            />
          </div>
          <ChevronRight className={cn("size-3 text-muted-foreground/30 transition-transform", collapsed && "rotate-90")} />
        </div>
      </button>
      {!collapsed && (
        <div className="px-3 pb-2 space-y-1 text-[10px] text-muted-foreground">
          {fields.email && <div className="truncate">{fields.email}</div>}
          {fields.phone && <div className="truncate">{fields.phone}</div>}
          {fields.location && <div className="truncate">{fields.location}</div>}
          {fields.links && fields.links.length > 0 && (
            <div className="flex flex-wrap gap-x-2">
              {fields.links.slice(0, 2).map((link, i) => (
                <span key={i} className="truncate max-w-[120px] text-accent/60">{link.label || link.url}</span>
              ))}
              {fields.links.length > 2 && <span className="text-muted-foreground/40">+{fields.links.length - 2}</span>}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default SectionOutline
