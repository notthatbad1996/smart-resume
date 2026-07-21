import { useAIAuditStore } from "@/store/ai-audit-store"
import { getSectionCompletion, getSectionHint } from "@/lib/resume-scoring"
import { ScrollArea } from "@/components/ui/scroll-area"
import { SectionRow } from "./section-row"
import { ItemRow } from "./item-row"
import { BasicInfoCard } from "./basic-info-card"
import { AICoachCard } from "./ai-coach-card"
import { useOutlineState } from "./use-outline-state"
import { SECTION_KIND_ICON, ITEM_ICON, getItemLabel, getItemMeta, hasItems } from "./utils"
import { cn } from "@/lib/utils"
import { FileText } from "lucide-react"

export function SectionOutline() {
  const {
    resume, sections, activeIndex, expandedItems, sectionIndices,
    setExpandedItems, toggleItems, jumpTo, jumpToItem,
    addItem, duplicateSection, deleteSection, deleteItem,
  } = useOutlineState()

  const auditIssues = useAIAuditStore((s) => s.issues)

  if (!resume) return null

  return (
    <div className="h-full flex flex-col select-none text-xs bg-gradient-to-b from-background to-cream/30">
      <BasicInfoCard sections={sections} resume={resume} />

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
              <ul className="px-1.5" role="listbox" aria-label="板块列表">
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
                  const itemCount = section.kind !== "basic"
                    ? `${(section as { items: unknown[] }).items?.length ?? 0}段` : undefined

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
                        onAddItem={showItems ? () => addItem(section, index) : undefined}
                        onDuplicate={() => duplicateSection(index)}
                        onDelete={() => { if (window.confirm(`确定删除"${section.title}"？`)) deleteSection(index) }}
                      >
                        {showItems && (
                          <div className={cn(
                            "overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]",
                            isExpanded ? "max-h-[2000px] opacity-100" : "max-h-0 opacity-0",
                          )}>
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
                                      onDelete={() => { if (window.confirm("确定删除此条目？")) deleteItem(index, itemIdx) }}
                                    />
                                  </li>
                                )
                              })}
                            </ul>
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
    </div>
  )
}

export default SectionOutline
