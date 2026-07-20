import { Button } from "@/components/ui/button"
import { AlertCircle, Sparkles } from "lucide-react"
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
    <div className="border-t border-accent/10 bg-accent/3 px-4 py-2 space-y-1">
      <div className="flex items-center gap-2 text-xs font-medium text-accent mb-1">
        <Sparkles className="size-3" />
        <span>{issues.length} 条优化建议 · 预计 +{totalImpact} 分</span>
      </div>
      {issues.map((issue) => (
        <div key={issue.id} className="flex items-start gap-2 py-1 text-xs">
          <AlertCircle className={issue.type === "critical" ? "size-3 text-destructive shrink-0 mt-0.5" : "size-3 text-accent shrink-0 mt-0.5"} />
          <span className="flex-1 text-foreground/80">{issue.title}</span>
          <Button
            variant="ghost"
            size="xs"
            className="shrink-0 h-5 text-[10px] px-1.5"
            onClick={() => onJumpToIssue(issue)}
          >
            {issue.actionType === "scroll" ? "填写" : issue.actionType === "ai-rewrite" ? "改写" : issue.actionType === "ai-draft" ? "起草" : "查看"}
          </Button>
        </div>
      ))}
    </div>
  )
}
