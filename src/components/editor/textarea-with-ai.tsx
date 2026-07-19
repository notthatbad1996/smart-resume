import { useState } from "react"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import { BulletAIPopover } from "./bullet-ai-popover"
import { DiffView } from "@/components/app/diff-view"
import { Sparkles, Check, X } from "lucide-react"

interface TextareaWithAIProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  rows?: number
  className?: string
}

/**
 * 带 AI 改写按钮的 Textarea 组件。
 * 右上角自动添加 ✨ AI 改写 按钮，支持 5 种改写方式。
 * AI 改写后显示差异对比，用户确认后才生效。
 */
export function TextareaWithAI({
  value,
  onChange,
  placeholder,
  rows,
  className,
}: TextareaWithAIProps) {
  const [pendingRewrite, setPendingRewrite] = useState<string | null>(null)

  return (
    <div className="relative">
      <Textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={rows}
        placeholder={placeholder}
        className={className}
      />
      <BulletAIPopover original={value} onAccept={(rewritten) => setPendingRewrite(rewritten)}>
        <button
          type="button"
          title="AI 改写 (5 种方式)"
          className="absolute top-1.5 right-1.5 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-medium bg-accent/12 text-accent hover:bg-accent/25 border border-accent/20 transition-colors"
        >
          <Sparkles className="size-2.5" />
          <span>AI 改写</span>
        </button>
      </BulletAIPopover>

      {pendingRewrite !== null && (
        <div className="mt-2 rounded-lg border border-border bg-background p-3 shadow-lg">
          <DiffView oldText={value} newText={pendingRewrite} />
          <div className="flex justify-end gap-2 mt-2">
            <Button size="xs" variant="ghost" onClick={() => setPendingRewrite(null)}>
              <X className="size-3" />
              拒绝
            </Button>
            <Button size="xs" onClick={() => {
              onChange(pendingRewrite)
              setPendingRewrite(null)
            }}>
              <Check className="size-3" />
              接受
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
