import { UnifiedScoreRing } from "@/components/app/unified-score-ring"

export { calculateHealthScore, calculateHealthBreakdown } from "@/lib/resume-scoring"
export type { HealthBreakdown } from "@/lib/resume-scoring"

export function HealthScore(props: {
  score: number
  size?: "sm" | "md" | "lg"
  showLabel?: boolean
  variant?: "ring" | "solid"
  className?: string
}) {
  return <UnifiedScoreRing {...props} />
}
