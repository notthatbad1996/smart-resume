import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { useAIStore } from "@/store/ai-store"
import { useResumeHistoryStore } from "@/store/resume-history-store"
import { useResumeStore } from "@/store/resume-store"
import { useApiKey } from "@/hooks/useApiKeyGuard"
import { generateBullets } from "@/ai/prompts"
import { useChatTriggerStore } from "@/store/chat-trigger-store"
import {
  Wand2,
  Loader2,
  RefreshCw,
  Check,
  X,
  Sparkles,
  ArrowRight,
  Key,
  Settings,
} from "lucide-react"
import { cn } from "@/lib/utils"

interface EmptySectionAIDraftProps {
  /** 当前段 (公司, 职位, 起止) */
  company: string
  role: string
  startDate: string
  endDate: string
  /** 接受结果 */
  onAccept: (bullets: string[]) => void
  /** 简历 id (用于活动记录) */
  resumeId?: string
  /** 目标位置 (用于撤销) */
  target?: { sectionIndex: number; itemIndex: number }
  /** 自定义触发器 (默认渲染一个空状态卡片) */
  children?: React.ReactNode
}

export function EmptySectionAIDraft({
  company,
  role,
  startDate,
  endDate,
  onAccept,
  resumeId: _resumeId,
  target,
  children,
}: EmptySectionAIDraftProps) {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState("")
  const [edited, setEdited] = useState("")
  const [count, setCount] = useState(4)
  const streamChat = useAIStore((s) => s.streamChat)
  const cancel = useAIStore((s) => s.cancel)

  // 订阅 section 顶部的 AI 改写触发器: 匹配上时自动打开 popover
  const rewriteTrigger = useChatTriggerStore((s) => s.rewriteTarget)
  useEffect(() => {
    if (
      rewriteTrigger &&
      target &&
      rewriteTrigger.sectionIndex === target.sectionIndex &&
      rewriteTrigger.itemIndex === target.itemIndex &&
      rewriteTrigger.bulletIndex === null
    ) {
      setOpen(true)
      useChatTriggerStore.getState().clearRewriteTarget()
    }
  }, [rewriteTrigger, target])
  const streaming = useAIStore((s) => s.streaming)
  const error = useAIStore((s) => s.error)
  const { hasKey } = useApiKey()

  const handleGenerate = async (n = count) => {
    if (streaming) return
    if (!hasKey) {
      navigate("/settings")
      setOpen(false)
      return
    }
    setDraft("")
    setEdited("")
    setCount(n)

    let full = ""
    try {
      for await (const chunk of streamChat(generateBullets(company, role, startDate, endDate, n))) {
        full += chunk
        setDraft(full)
      }
    } catch {
      // 错误已在 store 中
    }
  }

  const handleAccept = () => {
    const bullets = parseBullets(edited || draft)
    if (bullets.length === 0) return
    onAccept(bullets)
    toast.success(`已填入 ${bullets.length} 条 AI 要点`, {
      duration: 4000,
      action: {
        label: "撤销",
        onClick: () => {
          const history = useResumeHistoryStore.getState()
          const resumeStore = useResumeStore.getState()
          const currentResume = resumeStore.resumes.find(r => r.id === resumeStore.currentId)
          const prev = history.undo()
          if (prev && currentResume) {
            history.pushRedo(currentResume)
            resumeStore.updateResume(prev)
            toast.success("已撤销起草")
          }
        },
      },
    })
    handleClose()
  }

  const handleClose = () => {
    if (streaming) cancel()
    setOpen(false)
    setTimeout(() => {
      setDraft("")
      setEdited("")
    }, 200)
  }

  return (
    <Popover
      open={open}
      onOpenChange={(o) => {
        if (!o) handleClose()
        else setOpen(true)
      }}
    >
      <PopoverTrigger
        render={(children || (
          <button
            type="button"
            className={cn(
              "w-full mt-2 p-3 rounded-lg border-2 border-dashed border-accent/30",
              "bg-accent/5 hover:bg-accent/10 hover:border-accent/50",
              "transition-all flex items-center gap-2.5 group",
            )}
          >
            <span className="size-7 rounded-md bg-accent/15 text-accent flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
              <Wand2 className="size-3.5" />
            </span>
            <span className="flex-1 text-left">
              <div className="text-sm font-medium text-foreground">
                {company || role ? `让 AI 起草 ${count} 条工作要点` : "让 AI 帮你起草"}
              </div>
              <div className="text-[10px] text-muted-foreground">
                基于 {role || "该职位"} · {startDate || "?"} 推断
              </div>
            </span>
            <ArrowRight className="size-3.5 text-muted-foreground/40 group-hover:text-accent group-hover:translate-x-0.5 transition-all" />
          </button>
        )) as React.ReactElement}
      />
      <PopoverContent
        align="start"
        side="bottom"
        className="w-[480px] p-0 overflow-hidden"
        sideOffset={6}
      >
        <div className="flex items-center gap-2 px-3 py-2 border-b border-border/60 bg-secondary/20">
          <span className="size-6 rounded-md bg-accent/15 text-accent flex items-center justify-center">
            <Sparkles className="size-3.5" />
          </span>
          <span className="text-sm font-semibold">AI 起草工作要点</span>
          <span className="text-[10px] text-muted-foreground">
            {company || role || "基于角色推断"}
          </span>
          <div className="flex-1" />
          {!streaming && draft && (
            <Button variant="ghost" size="xs" onClick={() => handleGenerate()}>
              <RefreshCw className="size-3" />
              重新生成
            </Button>
          )}
        </div>

        <div className="p-3 max-h-[400px] overflow-y-auto">
          {!hasKey ? (
            <div className="py-6 text-center">
              <div className="size-9 rounded-full bg-accent/15 text-accent flex items-center justify-center mx-auto mb-2.5">
                <Key className="size-4" />
              </div>
              <div className="text-sm font-semibold">还未配置 AI</div>
              <p className="text-[11px] text-muted-foreground mt-1 leading-relaxed max-w-[320px] mx-auto">
                配置 API Key 后, AI 会基于已知公司与职位起草工作要点
              </p>
              <Button size="xs" variant="gold" className="mt-3" onClick={() => { navigate("/settings"); handleClose() }}>
                <Settings className="size-3" />
                前往设置
              </Button>
            </div>
          ) : (
            <>
          {streaming && !draft && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground py-4">
              <Loader2 className="size-3.5 animate-spin text-accent" />
              AI 正在基于「{role || company || "该角色"}」起草...
            </div>
          )}
          <Textarea
            value={edited || draft}
            onChange={(e) => setEdited(e.target.value)}
            rows={Math.max(8, (edited || draft).split("\n").length + 1)}
            className="text-sm leading-relaxed resize-none border-accent/30 focus:border-accent"
            placeholder={streaming ? "AI 生成中..." : "等待 AI 输出..."}
          />
          {streaming && draft && (
            <div className="flex items-center gap-1.5 text-[10px] text-accent mt-1">
              <Loader2 className="size-2.5 animate-spin" />
              流式输出中, 你可以预览 / 编辑
            </div>
          )}
          {error && <p className="text-xs text-destructive mt-2">{error}</p>}
            </>
          )}
        </div>

        {hasKey && (
        <div className="flex items-center justify-between gap-2 px-3 py-2 border-t border-border/60 bg-secondary/10">
          <span className="text-[10px] text-muted-foreground">
            每行一个要点, 空行会被忽略
          </span>
          <div className="flex items-center gap-1.5">
            <Button variant="ghost" size="xs" onClick={handleClose}>
              <X className="size-3" />
              取消
            </Button>
            <Button
              variant="gold"
              size="xs"
              onClick={handleAccept}
              disabled={!(edited || draft) || streaming}
            >
              <Check className="size-3" />
              填入要点
            </Button>
          </div>
        </div>
        )}
      </PopoverContent>
    </Popover>
  )
}

/**
 * 把 AI 输出的多行文本解析为 bullets 数组
 * - 以 "- " / "• " 开头的行视为要点
 * - 其它行也保留 (作为完整段落)
 */
function parseBullets(text: string): string[] {
  return text
    .split("\n")
    .map((l) => l.replace(/^[\s]*[-•*]\s*/, "").trim())
    .filter((l) => l.length > 0)
}
