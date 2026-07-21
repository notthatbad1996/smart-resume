import { useState } from "react"
import { useAIAuditStore } from "@/store/ai-audit-store"
import { useResumeStore } from "@/store/resume-store"
import { getSectionCompletion, getSectionHint } from "@/lib/resume-scoring"
import { ScrollArea } from "@/components/ui/scroll-area"
import { toast } from "sonner"
import { SectionRow } from "./section-row"
import { ItemRow } from "./item-row"
import { AICoachCard } from "./ai-coach-card"
import { useOutlineState } from "./use-outline-state"
import { SECTION_KIND_ICON, ITEM_ICON, getItemLabel, getItemMeta, hasItems } from "./utils"
import { cn } from "@/lib/utils"
import { FileText, AlertTriangle } from "lucide-react"
import type { ResumeSection } from "@/types/resume"
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogAction,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog"

export function SectionOutline() {
  const {
    resume, sections, activeIndex, expandedItems, sectionIndices,
    setExpandedItems, toggleItems, jumpTo, jumpToItem,
    addItem, duplicateSection, deleteSection, deleteItem,
  } = useOutlineState()

  const auditIssues = useAIAuditStore((s) => s.issues)
  const [pendingDelete, setPendingDelete] = useState<{ title: string; onConfirm: () => void } | null>(null)

  if (!resume) return null

  return (
    <div className="h-full flex flex-col select-none text-xs bg-gradient-to-b from-background to-cream/30">
      <ScrollArea className="flex-1">
        <div className="py-2">
          {sectionIndices.length > 0 && (
            <>
              {sectionIndices.filter((i) => hasItems(sections[i])).length >= 2 && (
                <div className="flex items-center justify-end px-3 py-1">
                  <button
                    onClick={() => {
                      const allExpanded = sectionIndices.every((i) => !hasItems(sections[i]) || expandedItems.has(i))
                      if (allExpanded) setExpandedItems(new Set())
                      else setExpandedItems(new Set(sectionIndices.filter((i) => hasItems(sections[i]))))
                    }}
                    className="text-[10px] text-muted-foreground/40 hover:text-accent hover:bg-accent/10 rounded px-1.5 py-0.5 transition-colors"
                  >
                    {sectionIndices.every((i) => !hasItems(sections[i]) || expandedItems.has(i)) ? "全部收起" : "全部展开"}
                  </button>
                </div>
              )}
              <ul className="space-y-1.5 px-1.5" role="listbox" aria-label="板块列表">
                {sectionIndices.map((index) => {
                  const section = sections[index]
                  const completion = getSectionCompletion(resume, index)
                  const hint = getSectionHint(resume, index)
                  const issueCount = auditIssues.filter((iss) => iss.sectionId === sections[index]?.id).length
                  const hasCritical = auditIssues.some((iss) => iss.sectionId === sections[index]?.id && iss.type === "critical")
                  const Icon = SECTION_KIND_ICON[section.kind] ?? FileText
                  const isActive = activeIndex === index
                  const status = completion >= 100 ? "done" : completion === 0 ? "empty" : "progress"
                  const showItems = hasItems(section)
                  const isExpanded = expandedItems.has(index)
                  const itemCount = section.kind === "basic"
                    ? `${Object.values((section as { fields: Record<string, unknown> }).fields).filter(Boolean).length} 项`
                    : `${(section as { items: unknown[] }).items?.length ?? 0}段`

                  return (
                    <li key={`${section.kind}-${index}`} role="option" aria-selected={isActive}>
                      <SectionRow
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
                        itemCount={itemCount}
                        onToggle={() => { if (showItems) toggleItems(index); else jumpTo(index) }}
                        onAddItem={showItems && section.kind !== "basic" ? () => addItem(section, index) : undefined}
                        onDuplicate={() => duplicateSection(index)}
                        onDelete={() => {
                          const deleted = sections[index]
                          setPendingDelete({
                            title: `"${deleted.title}"`,
                            onConfirm: () => {
                              deleteSection(index)
                              toast(`已删除"${deleted.title}"`, {
                                action: { label: "撤销", onClick: () => {
                                  const r = useResumeStore.getState().resumes.find((x) => x.id === useResumeStore.getState().currentId)
                                  if (!r) return
                                  const next = [...r.sections]
                                  next.splice(Math.min(index, next.length), 0, deleted)
                                  useResumeStore.getState().editResume({...r, sections: next, meta: {...r.meta, updatedAt: new Date().toISOString()}})
                                }},
                                duration: 5000,
                              })
                            },
                          })
                        }}
                      >
                        {showItems && (
                          <div className={cn(
                            "overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]",
                            isExpanded ? "max-h-[2000px] opacity-100" : "max-h-0 opacity-0",
                          )}>
                            {section.kind === "basic" ? (
                              <div className="ml-3 mt-1.5 mb-1 space-y-1">
                                {(Object.entries((section as { fields: Record<string, unknown> }).fields) as [string, unknown][]).filter(([k, v]) => v && typeof v === "string" && k !== "summary").map(([key, val]) => (
                                  <div key={key} className="flex items-center gap-2 px-2.5 py-1.5 text-xs text-muted-foreground/60 rounded-md border border-border/30 bg-card/50">
                                    <span className="text-[10px] text-muted-foreground/40 w-10 shrink-0 font-medium">{({ name: "姓名", title: "职位", email: "邮箱", phone: "电话", location: "地点" } as Record<string, string>)[key] || key}</span>
                                    <span className="truncate text-foreground/70">{val as string}</span>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <ul className="ml-8 mt-0.5 mb-0.5 border-l border-border/10 pl-2.5">
                                {(section as { items: Record<string, unknown>[] }).items.map((item, itemIdx) => {
                                  const { label, sublabel } = getItemLabel(section.kind, item)
                                  const ItemIcon = ITEM_ICON[section.kind] ?? FileText
                                  const meta = getItemMeta(section.kind, item)
                                  return (
                                    <li key={itemIdx}>
                                      <ItemRow
                                        sectionIndex={index}
                                        itemIndex={itemIdx}
                                        label={label}
                                        sublabel={sublabel}
                                        meta={meta}
                                        Icon={ItemIcon}
                                        onClick={() => jumpToItem(index, itemIdx)}
                                        onDelete={() => {
                                          setPendingDelete({
                                            title: "此条目",
                                            onConfirm: () => {
                                              const sec = sections[index]
                                              if (!('items' in sec)) return
                                              const item = sec.items[itemIdx]
                                              deleteItem(index, itemIdx)
                                              toast("已删除", {
                                                action: { label: "撤销", onClick: () => {
                                                  const r = useResumeStore.getState().resumes.find((x) => x.id === useResumeStore.getState().currentId)
                                                  if (!r) return
                                                  const s = r.sections[index]
                                                  if (!('items' in s)) return
                                                  const items = [...s.items]
                                                  items.splice(itemIdx, 0, item)
                                                  const next = [...r.sections]
                                                  next[index] = { ...s, items } as ResumeSection
                                                  useResumeStore.getState().editResume({...r, sections: next, meta: {...r.meta, updatedAt: new Date().toISOString()}})
                                                }},
                                                duration: 5000,
                                              })
                                            },
                                          })
                                        }}
                                      />
                                    </li>
                                  )
                                })}
                              </ul>
                            )}
                          </div>
                        )}
                      </SectionRow>
                    </li>
                  )
                })}
              </ul>
            </>
          )}
        </div>
      </ScrollArea>

      <div className="shrink-0 px-3 pb-3 pt-1.5">
        <AICoachCard resume={resume} />
      </div>

      <AlertDialog open={!!pendingDelete} onOpenChange={(open) => { if (!open) setPendingDelete(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogMedia>
              <AlertTriangle className="size-5 text-destructive" />
            </AlertDialogMedia>
            <AlertDialogTitle>确认删除</AlertDialogTitle>
            <AlertDialogDescription>
              确定删除{pendingDelete?.title}吗？此操作可通过撤销恢复。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setPendingDelete(null)}>取消</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={() => { pendingDelete?.onConfirm(); setPendingDelete(null) }}>删除</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

export default SectionOutline
