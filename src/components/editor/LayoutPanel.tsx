import type { Resume } from "@/types/resume"
import type { Skeleton, LayoutConfig } from "@/components/template/types"
import { useResumeStore } from "@/store/resume-store"
import { resolveSkeleton, resolveLayout } from "@/components/template/resolver"
import { getDefaultPlacement } from "@/components/template/presets"

interface Props {
  resume: Resume
}

export function LayoutPanel({ resume }: Props) {
  const editResume = useResumeStore((s) => s.editResume)
  const skeleton = resolveSkeleton(resume.meta)
  const layout = resolveLayout(resume.meta)

  const setSkeleton = (newSkeleton: Skeleton) => {
    const newLayout: LayoutConfig = {
      ...layout,
      placement: getDefaultPlacement(resume.sections, newSkeleton),
    }
    editResume({
      ...resume,
      meta: {
        ...resume.meta,
        skeleton: newSkeleton,
        layout: newLayout,
        updatedAt: new Date().toISOString(),
      },
    })
  }

  const setColumnRatio = (leftPct: number) => {
    editResume({
      ...resume,
      meta: {
        ...resume.meta,
        layout: {
          ...layout,
          columns: { left: { width: leftPct }, right: { width: 100 - leftPct } },
        },
        updatedAt: new Date().toISOString(),
      },
    })
  }

  const moveSection = (sectionId: string, toColumn: "left" | "right", toOrder: number) => {
    const newPlacement = layout.placement.map((p) =>
      p.sectionId === sectionId ? { ...p, column: toColumn, order: toOrder } : p,
    )
    editResume({
      ...resume,
      meta: {
        ...resume.meta,
        layout: { ...layout, placement: newPlacement },
        updatedAt: new Date().toISOString(),
      },
    })
  }

  const leftSections = layout.placement.filter((p) => p.column === "left").sort((a, b) => a.order - b.order)
  const rightSections = layout.placement.filter((p) => p.column === "right").sort((a, b) => a.order - b.order)

  const sectionTitles = new Map(resume.sections.map((s) => [s.id, s.title]))

  return (
    <div className="space-y-4 p-4">
      <div>
        <label className="text-xs font-medium text-muted-foreground">布局</label>
        <div className="flex gap-2 mt-1">
          {(["1col", "2col"] as Skeleton[]).map((s) => (
            <button
              key={s}
              onClick={() => setSkeleton(s)}
              className={`flex-1 px-3 py-2 rounded-lg text-xs font-medium border transition-all ${
                skeleton === s
                  ? "border-accent bg-accent/10 text-accent"
                  : "border-border text-muted-foreground hover:border-accent/40"
              }`}
            >
              {s === "1col" ? "单列" : "双列"}
            </button>
          ))}
        </div>
      </div>

      {skeleton === "2col" && (
        <div>
          <label className="text-xs font-medium text-muted-foreground">
            侧边栏宽度: {layout.columns.left?.width ?? 30}%
          </label>
          <input
            type="range"
            min={20}
            max={50}
            value={layout.columns.left?.width ?? 30}
            onChange={(e) => setColumnRatio(Number(e.target.value))}
            className="w-full mt-1"
          />
        </div>
      )}

      {skeleton === "2col" && (
        <div className="space-y-3">
          <label className="text-xs font-medium text-muted-foreground">区块排列</label>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-lg border border-border/60 p-2 min-h-[80px]">
              <p className="text-[10px] text-muted-foreground mb-1 font-medium">侧边栏</p>
              <div className="space-y-1">
                {leftSections.map((p) => (
                  <SectionChip
                    key={p.sectionId}
                    label={sectionTitles.get(p.sectionId) ?? "未知"}
                    onMoveRight={() => moveSection(p.sectionId, "right", rightSections.length)}
                  />
                ))}
              </div>
            </div>
            <div className="rounded-lg border border-border/60 p-2 min-h-[80px]">
              <p className="text-[10px] text-muted-foreground mb-1 font-medium">主区域</p>
              <div className="space-y-1">
                {rightSections.map((p) => (
                  <SectionChip
                    key={p.sectionId}
                    label={sectionTitles.get(p.sectionId) ?? "未知"}
                    onMoveLeft={() => moveSection(p.sectionId, "left", leftSections.length)}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function SectionChip({ label, onMoveRight, onMoveLeft }: {
  label: string
  onMoveRight?: () => void
  onMoveLeft?: () => void
}) {
  return (
    <div className="flex items-center justify-between gap-1 px-2 py-1 rounded bg-secondary/50 text-xs">
      <span className="truncate">{label}</span>
      <div className="flex gap-0.5">
        {onMoveLeft && (
          <button onClick={onMoveLeft} className="size-4 flex items-center justify-center rounded hover:bg-secondary text-muted-foreground">
            ←
          </button>
        )}
        {onMoveRight && (
          <button onClick={onMoveRight} className="size-4 flex items-center justify-center rounded hover:bg-secondary text-muted-foreground">
            →
          </button>
        )}
      </div>
    </div>
  )
}
