import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Sparkles, ChevronDown } from "lucide-react"
import type { ScoredIssue } from "@/lib/resume-scoring"

interface SectionAICardProps {
  sectionIndex: number
  issues: ScoredIssue[]
  totalImpact: number
  onJumpToIssue: (issue: ScoredIssue) => void
}

export function SectionAICard({ sectionIndex: _sectionIndex, issues, totalImpact, onJumpToIssue }: SectionAICardProps) {
  if (issues.length === 0) return null

  return (
    <Collapsible className="mt-2 rounded-lg border border-accent/20 bg-accent/3">
      <CollapsibleTrigger className="flex items-center gap-2 w-full px-3 py-2 text-xs text-left">
        <Sparkles className="size-3 text-accent shrink-0" />
        <span className="font-medium text-foreground/80 flex-1">
          {issues.length} 条优化建议
        </span>
        <span className="text-muted-foreground/60">+{totalImpact} 分</span>
        <ChevronDown className="size-3 text-muted-foreground/40 transition-transform ui-open:rotate-180" />
      </CollapsibleTrigger>
      <CollapsibleContent className="px-3 pb-2 space-y-1.5">
        {issues.map((issue) => (
          <div
            key={issue.id}
            className="flex items-start gap-2 rounded-md px-2 py-1.5 text-xs hover:bg-accent/5"
          >
            <Badge
              variant={issue.type === "critical" ? "destructive" : issue.type === "improve" ? "default" : "secondary"}
              className="shrink-0 mt-0.5 text-[10px] px-1 py-0"
            >
              {issue.type === "critical" ? "重要" : issue.type === "improve" ? "建议" : "提示"}
            </Badge>
            <div className="flex-1 min-w-0">
              <div className="font-medium text-foreground/80">{issue.title}</div>
              <div className="text-muted-foreground/70 mt-0.5">{issue.description}</div>
            </div>
            <Button
              variant="ghost"
              size="xs"
              className="shrink-0 h-6 text-[11px]"
              onClick={() => onJumpToIssue(issue)}
            >
              {issue.actionType === "scroll" ? "去填写" : issue.actionType === "ai-rewrite" ? "AI 改写" : issue.actionType === "ai-draft" ? "AI 起草" : "查看"}
            </Button>
          </div>
        ))}
      </CollapsibleContent>
    </Collapsible>
  )
}
