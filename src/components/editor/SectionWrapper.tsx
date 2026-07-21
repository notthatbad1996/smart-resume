import { Button } from "@/components/ui/button"
import {
  Collapsible,
  CollapsibleTrigger,
  CollapsibleContent,
} from "@/components/ui/collapsible"
import {
  ChevronUp,
  ChevronDown,
  Trash2,
  Check,
  Circle,
  AlertCircle,
  ChevronRight,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { memo, type ReactNode } from "react"
import type { ScoredIssue } from "@/lib/resume-scoring"
import { SectionAICard } from "./section-ai-card"

interface SectionWrapperProps {
  title: string
  badge?: string
  children: ReactNode
  onDelete?: () => void
  onMoveUp?: () => void
  onMoveDown?: () => void
  defaultOpen?: boolean
  hint?: string
  completion?: number
  aiIssueCount?: number
  hasCriticalIssue?: boolean
  aiIssues?: ScoredIssue[]
  onJumpToSection?: (sectionIndex: number) => void
  onJumpToItem?: (sectionIndex: number, itemIndex: number) => void
}

export const SectionWrapper = memo(function SectionWrapper({
  title,
  badge,
  children,
  onDelete,
  onMoveUp,
  onMoveDown,
  hint,
  completion,
  aiIssueCount = 0,
  hasCriticalIssue = false,
  aiIssues,
  onJumpToSection,
  onJumpToItem,
  sectionIndex,
}: SectionWrapperProps & { sectionIndex?: number }) {
  const completionState =
    completion === undefined
      ? null
      : completion >= 100
        ? "done"
        : completion === 0
          ? "empty"
          : "progress"

  return (
    <Collapsible
      defaultOpen={true}
      data-section-index={sectionIndex}
      className={cn(
        "border-b border-border/50 scroll-mt-4",
        hasCriticalIssue && "border-destructive/30",
      )}
    >
      <header className="flex items-center gap-1.5 px-4 h-10">
        <CollapsibleTrigger className="flex items-center gap-1.5 flex-1 min-w-0 text-left cursor-pointer">
          <ChevronRight className="size-3.5 text-muted-foreground/40 transition-transform data-open:rotate-90 shrink-0" />
          <h3 className="text-sm font-semibold text-foreground truncate">
            {title}
          </h3>
          {badge && (
            <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-accent/10 text-accent shrink-0">
              {badge}
            </span>
          )}
          {aiIssueCount > 0 && (
            <span
              className={cn(
                "inline-flex items-center gap-0.5 text-[10px] font-medium px-1.5 py-0.5 rounded shrink-0",
                hasCriticalIssue
                  ? "bg-destructive/10 text-destructive"
                  : "bg-accent/10 text-accent",
              )}
            >
              <AlertCircle className="size-2.5" />
              {aiIssueCount}
            </span>
          )}
          {completionState && (
            <span
              className={cn(
                "inline-flex items-center gap-1 text-[10px] font-medium shrink-0",
                completionState === "done" && "text-success",
                completionState === "empty" && "text-muted-foreground/50",
                completionState === "progress" && "text-accent",
              )}
              title={hint ?? `完成度 ${completion}%`}
            >
              {completionState === "done" ? (
                <Check className="size-3" strokeWidth={2.5} />
              ) : (
                <>
                  <Circle
                    className={cn(
                      "size-2.5 fill-current",
                      completionState === "empty" && "opacity-30",
                    )}
                  />
                  {hint && <span className="hidden sm:inline">{hint}</span>}
                </>
              )}
            </span>
          )}
        </CollapsibleTrigger>

        {onMoveUp && (
          <Button variant="ghost" size="icon-xs" onClick={onMoveUp} aria-label="上移">
            <ChevronUp className="size-3" />
          </Button>
        )}
        {onMoveDown && (
          <Button variant="ghost" size="icon-xs" onClick={onMoveDown} aria-label="下移">
            <ChevronDown className="size-3" />
          </Button>
        )}
        {onDelete && (
          <Button variant="ghost" size="icon-xs" onClick={onDelete} aria-label="删除" className="hover:text-destructive">
            <Trash2 className="size-3" />
          </Button>
        )}
      </header>

      <CollapsibleContent className="animate-fade-up">
        <div className="px-4 pb-4">{children}</div>
      </CollapsibleContent>

      {aiIssues && aiIssues.length > 0 && (
        <SectionAICard
          sectionIndex={sectionIndex!}
          issues={aiIssues}
          totalImpact={aiIssues.reduce((s, i) => s + i.impact, 0)}
          onJumpToIssue={(issue) => {
            if (issue.target?.itemIndex !== undefined && onJumpToItem) {
              onJumpToItem(sectionIndex!, issue.target.itemIndex)
            } else if (onJumpToSection) {
              onJumpToSection(sectionIndex!)
            }
          }}
        />
      )}
    </Collapsible>
  )
})
