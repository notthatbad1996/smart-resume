import { useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { BulletAIPopover } from "./bullet-ai-popover"
import { Plus, X, Sparkles, Check } from "lucide-react"
import { cn } from "@/lib/utils"
import { useAIRewriteTrigger } from "@/store/ai-rewrite-trigger-store"

interface BulletEditorProps {
  bullets: string[]
  onChange: (bullets: string[]) => void
  onAIRewrite?: (
    index: number,
    rewritten: string,
    original?: string,
  ) => void
  placeholder?: string
  resumeId?: string
  /** 目标位置 (用于撤销) */
  target?: { sectionIndex: number; itemIndex: number }
}

export function BulletEditor({
  bullets,
  onChange,
  onAIRewrite,
  placeholder = "用 STAR 法则描述: 情境 → 任务 → 行动 → 结果。建议至少 30 字, 包含 1-2 个量化数据。",
  resumeId,
  target,
}: BulletEditorProps) {
  // 第一条 bullet 的 AI 改写按钮 ref — 供 section 顶部 AI 改写按钮触发
  const firstBulletBtnRef = useRef<HTMLButtonElement>(null)
  // 订阅外部触发 (section 顶部 "AI 改写" 按钮)
  const rewriteTrigger = useAIRewriteTrigger((s) => s.target)
  useEffect(() => {
    if (
      rewriteTrigger &&
      target &&
      rewriteTrigger.sectionIndex === target.sectionIndex &&
      rewriteTrigger.itemIndex === target.itemIndex &&
      rewriteTrigger.bulletIndex === 0
    ) {
      // 延一帧触发, 确保 popover 的 ref 已挂载
      setTimeout(() => {
        firstBulletBtnRef.current?.click()
      }, 30)
      useAIRewriteTrigger.getState().clear()
    }
  }, [rewriteTrigger, target])

  return (
    <div className="space-y-2">
      {bullets.map((b, i) => {
        const wordCount = b.trim().length
        const isEmpty = !b.trim()
        const isShort = wordCount > 0 && wordCount < 25
        const isGood = wordCount >= 30 && /\d/.test(b)
        return (
          <div
            key={i}
            className={cn(
              "group relative rounded-lg border border-transparent transition-all",
              isEmpty && "border-dashed border-border/40",
              !isEmpty && isShort && "border-amber-300/30 bg-amber-50/30 dark:bg-amber-950/10",
              isGood && "border-success/30 bg-success/5",
            )}
          >
            <Textarea
              value={b}
              onChange={(e) => {
                const next = [...bullets]
                next[i] = e.target.value
                onChange(next)
              }}
              className={cn(
                "min-h-[60px] resize-y pr-24 text-sm leading-relaxed border-0 focus-visible:ring-0 bg-transparent",
              )}
              placeholder={i === 0 ? placeholder : "继续描述..."}
            />
            {/* AI 改写按钮: 永远可见 (不只是悬停) — 让入口更显眼 */}
            {onAIRewrite && (
              <BulletAIPopover
                original={b}
                resumeId={resumeId}
                target={target ? { ...target, bulletIndex: i } : undefined}
                onAccept={(rewritten) => onAIRewrite(i, rewritten, b)}
              >
                <button
                  ref={i === 0 ? firstBulletBtnRef : undefined}
                  type="button"
                  title="AI 改写 (5 种方式)"
                  className={cn(
                    "absolute top-1.5 right-7 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-medium transition-colors",
                    "bg-accent/12 text-accent hover:bg-accent/25 border border-accent/20",
                    isEmpty && "opacity-70",
                  )}
                >
                  <Sparkles className="size-2.5" />
                  <span>AI 改写</span>
                </button>
              </BulletAIPopover>
            )}
            <button
              type="button"
              onClick={() => onChange(bullets.filter((_, j) => j !== i))}
              title="删除要点"
              className="absolute top-1.5 right-1.5 size-5 flex items-center justify-center rounded text-muted-foreground/60 hover:text-destructive hover:bg-destructive/10 transition-colors"
            >
              <X className="size-3" />
            </button>
            {/* 字数 + 质量提示 */}
            {!isEmpty && (
              <div className="absolute bottom-1.5 right-1.5 flex items-center gap-1 text-[10px] font-mono text-muted-foreground/60 pointer-events-none">
                {isGood && (
                  <span className="inline-flex items-center gap-0.5 text-success/80">
                    <Check className="size-2.5" />
                  </span>
                )}
                <span>{wordCount} 字</span>
              </div>
            )}
          </div>
        )
      })}
      <Button
        variant="outline"
        size="sm"
        onClick={() => onChange([...bullets, ""])}
        className="w-full border-dashed"
      >
        <Plus className="size-3.5" />
        添加要点
      </Button>
    </div>
  )
}
