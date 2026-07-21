import { useRef, useEffect, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { BulletAIPopover } from "./bullet-ai-popover"
import { Plus, X, Sparkles, Check } from "lucide-react"
import { cn } from "@/lib/utils"
import { useChatTriggerStore } from "@/store/chat-trigger-store"
import { useResumeStore } from "@/store/resume-store"

interface BulletEditorProps {
  bullets: string[]
  onChange: (bullets: string[]) => void
  placeholder?: string
  resumeId?: string
  /** 目标位置 (用于撤销 + AI 改写) */
  target?: { sectionIndex: number; itemIndex: number }
}

export function BulletEditor({
  bullets,
  onChange,
  placeholder = "用 STAR 法则描述: 情境 → 任务 → 行动 → 结果。建议至少 30 字, 包含 1-2 个量化数据。",
  resumeId,
  target,
}: BulletEditorProps) {
  // 第一条 bullet 的 AI 改写按钮 ref — 供 section 顶部 AI 改写按钮触发
  const firstBulletBtnRef = useRef<HTMLButtonElement>(null)
  // 订阅外部触发 (section 顶部 "AI 改写" 按钮)
  const rewriteTrigger = useChatTriggerStore((s) => s.rewriteTarget)

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>, i: number) => {
      // Cmd/Ctrl+Enter 在下方插入新要点
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault()
        const next = [...bullets]
        next.splice(i + 1, 0, "")
        onChange(next)
        // 下方 input 自动聚焦 (下一帧, 等待 DOM 更新)
        requestAnimationFrame(() => {
          const container = e.currentTarget.closest("[data-bullet-container]")
          if (!container) return
          const textareas = container.querySelectorAll("textarea")
          if (textareas[i + 1]) textareas[i + 1].focus()
        })
      }
      // 删除空行 (退格到空时移除)
      if (e.key === "Backspace" && i > 0 && !bullets[i].trim() && !e.currentTarget.value) {
        e.preventDefault()
        onChange(bullets.filter((_, j) => j !== i))
      }
    },
    [bullets, onChange],
  )

  useEffect(() => {
    if (
      rewriteTrigger &&
      target &&
      rewriteTrigger.sectionIndex === target.sectionIndex &&
      rewriteTrigger.itemIndex === target.itemIndex &&
      rewriteTrigger.bulletIndex === 0
    ) {
      setTimeout(() => {
        firstBulletBtnRef.current?.click()
      }, 30)
      useChatTriggerStore.getState().clearRewriteTarget()
    }
  }, [rewriteTrigger, target])

  return (
    <div className="space-y-2" data-bullet-container>
  {bullets.map((b, i) => {
    const wordCount = b.trim() ? b.trim().split(/\s+/).length : 0
    const isEmpty = !b.trim()
    const isShort = wordCount > 0 && wordCount < 25
    const isGood = wordCount >= 30 && /\d/.test(b)
    return (
      <div
        key={`${b}-${i}`}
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
              onKeyDown={(e) => handleKeyDown(e, i)}
              className={cn(
                "min-h-[60px] resize-y pr-24 text-sm leading-relaxed border-0 focus-visible:ring-0 bg-transparent",
              )}
              placeholder={i === 0 ? placeholder : "继续描述..."}
            />
            {/* AI 改写按钮: 悬停/聚焦时显现 */}
            {target && (
              <BulletAIPopover
                original={b}
                resumeId={resumeId}
                target={target ? { ...target, bulletIndex: i } : undefined}
                onAccept={(rewritten) => {
                  useResumeStore.getState().applyBulletRewrite(
                    target.sectionIndex,
                    target.itemIndex,
                    i,
                    rewritten,
                  )
                }}
              >
                <button
                  ref={i === 0 ? firstBulletBtnRef : undefined}
                  type="button"
                  title="AI 改写 (5 种方式)"
                  tabIndex={-1}
                  className={cn(
                    "absolute top-1.5 right-7 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-medium transition-all",
                    "bg-accent/12 text-accent hover:bg-accent/25 border border-accent/20",
                    "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100",
                  )}
                >
                  <Sparkles className="size-2.5" />
                  <span>AI 改写</span>
                </button>
              </BulletAIPopover>
            )}
            <button
              type="button"
              tabIndex={-1}
              onClick={() => onChange(bullets.filter((_, j) => j !== i))}
              title="删除要点"
              className="absolute top-1.5 right-1.5 size-5 flex items-center justify-center rounded text-muted-foreground/60 hover:text-destructive hover:bg-destructive/10 transition-colors opacity-0 group-hover:opacity-100 group-focus-within:opacity-100"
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
