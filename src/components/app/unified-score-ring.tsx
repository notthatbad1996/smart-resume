import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { Progress } from "@/components/ui/progress"
import { cn } from "@/lib/utils"

interface UnifiedScoreRingProps {
  score: number
  size?: "sm" | "md" | "lg"
  showLabel?: boolean
  variant?: "ring" | "solid"
  breakdown?: Array<{ label: string; score: number; maxScore: number }>
  className?: string
}

const DIMS = {
  sm: { box: 36, stroke: 3, font: "text-[11px]" },
  md: { box: 56, stroke: 4, font: "text-base" },
  lg: { box: 80, stroke: 5, font: "text-xl" },
} as const

const COLOR =
  (s: number) => s >= 80 ? "stroke-success text-success" : s >= 50 ? "stroke-accent text-accent" : "stroke-muted-foreground/40 text-muted-foreground/60"

export function UnifiedScoreRing({
  score,
  size = "md",
  showLabel = true,
  variant = "ring",
  breakdown,
  className,
}: UnifiedScoreRingProps) {
  const dim = DIMS[size]
  const r = (dim.box - dim.stroke) / 2
  const c = 2 * Math.PI * r
  const offset = c - (Math.max(0, Math.min(100, score)) / 100) * c
  const colorClass = COLOR(score)
  const label = score >= 80 ? "出色" : score >= 50 ? "不错" : score > 0 ? "待完善" : "空"

  const ring = (
    <div className={cn("inline-flex items-center gap-2", className)}>
      <div className="relative" style={{ width: dim.box, height: dim.box }}>
        <svg width={dim.box} height={dim.box} className="-rotate-90">
          <circle cx={dim.box / 2} cy={dim.box / 2} r={r} fill="none" className="stroke-muted/60" strokeWidth={dim.stroke} />
          <circle
            cx={dim.box / 2} cy={dim.box / 2} r={r} fill="none"
            className={cn(colorClass, "transition-all duration-700 ease-out")}
            strokeWidth={dim.stroke} strokeDasharray={c} strokeDashoffset={offset} strokeLinecap="round"
          />
        </svg>
        <div className={cn("absolute inset-0 flex items-center justify-center font-mono font-semibold tabular-nums", dim.font)}>
          {score}
        </div>
      </div>
      {showLabel && (
        <div className="flex flex-col leading-tight">
          <span className="text-[10px] text-muted-foreground uppercase tracking-wider">健康度</span>
          <span className="text-sm font-medium">{label}</span>
        </div>
      )}
    </div>
  )

  if (!breakdown || breakdown.length === 0) return ring

  return (
    <Tooltip>
      <TooltipTrigger asChild>{ring}</TooltipTrigger>
      <TooltipContent side="left" className="w-52 p-3 space-y-2">
        <div className="text-xs font-semibold text-foreground/80">评分详情</div>
        {breakdown.map((b) => (
          <div key={b.label} className="space-y-0.5">
            <div className="flex justify-between text-[11px]">
              <span className="text-muted-foreground">{b.label}</span>
              <span className={cn("font-mono tabular-nums", COLOR((b.score / b.maxScore) * 100))}>
                {b.score}/{b.maxScore}
              </span>
            </div>
            <Progress value={(b.score / b.maxScore) * 100} className="h-1" />
          </div>
        ))}
      </TooltipContent>
    </Tooltip>
  )
}
