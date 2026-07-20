import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { toast } from "sonner"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Button } from "@/components/ui/button"
import { useAIStore } from "@/store/ai-store"
import { useResumeHistoryStore } from "@/store/resume-history-store"
import { useResumeStore } from "@/store/resume-store"
import { useApiKey } from "@/hooks/useApiKeyGuard"
import { rewriteBullet, type BulletAction } from "@/ai/prompts"
import {
  Sparkles,
  Star,
  Hash,
  Minimize2,
  Briefcase,
  Languages,
  Loader2,
  Check,
  X,
  Key,
  Settings,
  RefreshCw,
  type LucideIcon,
} from "lucide-react"
import { cn } from "@/lib/utils"

interface BulletAIPopoverProps {
  /** 当前要点文字 */
  original: string
  /** 接受改写结果 */
  onAccept: (rewritten: string) => void
  /** 简历 id (用于活动记录) */
  resumeId?: string
  /** 目标位置 (用于撤销) */
  target?: { sectionIndex: number; itemIndex: number; bulletIndex: number }
  /** 自定义触发器 (一般传 AI 按钮) */
  children: React.ReactNode
}

interface ActionMeta {
  id: BulletAction
  label: string
  description: string
  icon: LucideIcon
  /** 是否高亮推荐 (当 bullet 满足条件时) */
  shouldRecommend?: (text: string) => boolean
}

const ACTIONS: ActionMeta[] = [
  {
    id: "star",
    label: "STAR 改写",
    description: "情境→任务→行动→结果, 经典结构",
    icon: Star,
  },
  {
    id: "quantify",
    label: "加入量化",
    description: "加点具体数字、百分比、绝对值",
    icon: Hash,
    shouldRecommend: (text) => text.length > 15 && !/\d/.test(text),
  },
  {
    id: "shorten",
    label: "更简洁",
    description: "压缩到 30 字以内, 保留重点",
    icon: Minimize2,
    shouldRecommend: (text) => text.length > 50,
  },
  {
    id: "formal",
    label: "更专业",
    description: "把口语表达改成招聘场景用语",
    icon: Briefcase,
  },
  {
    id: "translate",
    label: "翻译英文",
    description: "输出英文版本, 适合外企",
    icon: Languages,
  },
]

export function BulletAIPopover({ original, onAccept, resumeId: _resumeId, target: _target, children }: BulletAIPopoverProps) {
  const navigate = useNavigate()
  const streamChat = useAIStore((s) => s.streamChat)
  const cancel = useAIStore((s) => s.cancel)
  const streaming = useAIStore((s) => s.streaming)
  const error = useAIStore((s) => s.error)
  const { hasKey } = useApiKey()

  const [open, setOpen] = useState(false)
  const [activeAction, setActiveAction] = useState<BulletAction | null>(null)
  const [result, setResult] = useState("")
  const [edited, setEdited] = useState("")

  const handleAction = async (action: BulletAction) => {
    if (streaming) return
    if (!hasKey) {
      navigate("/settings")
      setOpen(false)
      return
    }
    setActiveAction(action)
    setResult("")
    setEdited("")

    let full = ""
    try {
      for await (const chunk of streamChat(rewriteBullet(original, action))) {
        full += chunk
        setResult(full)
      }
    } catch {
      // 错误已在 store 中
    }
  }

  const handleRegenerate = () => {
    if (activeAction) {
      handleAction(activeAction)
    }
  }

  const handleAccept = () => {
    const finalText = edited || result
    onAccept(finalText)
    toast.success(`已应用「${ACTIONS.find((a) => a.id === activeAction)?.label ?? "AI 改写"}」`, {
      description: finalText.slice(0, 60) + (finalText.length > 60 ? "…" : ""),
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
            toast.success("已撤销改写")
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
      setActiveAction(null)
      setResult("")
      setEdited("")
    }, 200)
  }

  const activeMeta = ACTIONS.find((a) => a.id === activeAction)

  return (
    <Popover
      open={open}
      onOpenChange={(o) => {
        if (!o) handleClose()
        else setOpen(true)
      }}
    >
      <PopoverTrigger render={children as React.ReactElement} />
      <PopoverContent
        align="end"
        side="top"
        className="w-[420px] p-0 overflow-hidden"
        sideOffset={8}
      >
        {!activeAction ? (
          // === 动作选择 ===
          <div className="p-2">
            <div className="px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Sparkles className="size-3 text-accent" />
              AI 改写 · 5 种方式
            </div>
            {!hasKey ? (
              <div className="m-2 rounded-lg border border-accent/30 bg-accent/5 p-3 text-center">
                <div className="size-8 rounded-full bg-accent/15 text-accent flex items-center justify-center mx-auto mb-2">
                  <Key className="size-4" />
                </div>
                <div className="text-sm font-semibold">还未配置 AI</div>
                <p className="text-[11px] text-muted-foreground mt-1 leading-relaxed">
                  配置 API Key 后即可用 5 种方式改写要点
                </p>
                <Button size="xs" variant="gold" className="mt-2.5 w-full" onClick={() => { navigate("/settings"); setOpen(false) }}>
                  <Settings className="size-3" />
                  前往设置
                </Button>
              </div>
            ) : (
            <>
            <div className="space-y-0.5">
              {ACTIONS.map((a) => {
                const recommended = a.shouldRecommend?.(original)
                return (
                  <button
                    key={a.id}
                    onClick={() => handleAction(a.id)}
                    disabled={streaming}
                    className={cn(
                      "w-full flex items-start gap-2.5 px-2.5 py-2 rounded-md text-left transition-colors",
                      "hover:bg-accent/10 hover:text-foreground",
                      "disabled:opacity-50 disabled:cursor-not-allowed",
                    )}
                  >
                    <span
                      className={cn(
                        "size-7 rounded-md flex items-center justify-center shrink-0",
                        recommended
                          ? "bg-accent/15 text-accent"
                          : "bg-secondary text-muted-foreground",
                      )}
                    >
                      <a.icon className="size-3.5" />
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="flex items-center gap-1.5">
                        <span className="text-sm font-medium">{a.label}</span>
                        {recommended && (
                          <span className="text-[9px] font-semibold uppercase tracking-wider px-1 py-0.5 rounded bg-accent/20 text-accent">
                            推荐
                          </span>
                        )}
                      </span>
                      <span className="block text-[11px] text-muted-foreground leading-snug">
                        {a.description}
                      </span>
                    </span>
                  </button>
                )
              })}
            </div>
            <div className="mt-1 pt-1.5 border-t border-border/60 px-2.5 py-1.5 text-[10px] text-muted-foreground/70">
              提示: 缺数字的要点推荐「加入量化」, 超过 50 字推荐「更简洁」
            </div>
            </>
            )}
          </div>
        ) : (
          // === 结果展示 ===
          <div className="flex flex-col max-h-[480px]">
            {/* 头部 */}
            <div className="flex items-center gap-2 px-3 py-2 border-b border-border/60 bg-secondary/20">
              {activeMeta && (
                <>
                  <span className="size-6 rounded-md bg-accent/15 text-accent flex items-center justify-center">
                    <activeMeta.icon className="size-3.5" />
                  </span>
                  <span className="text-sm font-medium">{activeMeta.label}</span>
                </>
              )}
              <div className="flex-1" />
              <Button
                variant="ghost"
                size="xs"
                onClick={handleRegenerate}
                disabled={streaming}
              >
                <RefreshCw className="size-3" />
                重新生成
              </Button>
            </div>

            {/* 原始 */}
            <div className="px-3 pt-2 pb-1">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                原始
              </div>
              <div className="text-xs text-muted-foreground bg-secondary/40 rounded-md px-2.5 py-1.5 leading-relaxed">
                {original}
              </div>
            </div>

            {/* 结果 (可编辑) */}
            <div className="px-3 pt-1 pb-2 flex-1">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-accent mb-1 flex items-center gap-1">
                <Sparkles className="size-2.5" />
                AI 结果
              </div>
              <div className="relative">
                <textarea
                  value={edited || result}
                  onChange={(e) => setEdited(e.target.value)}
                  className="w-full min-h-[100px] max-h-[180px] text-xs leading-relaxed rounded-md border border-accent/40 bg-accent/5 px-2.5 py-2 focus:border-accent focus:ring-2 focus:ring-accent/20 outline-none resize-none"
                  placeholder={streaming ? "生成中..." : error || "等待 AI 输出..."}
                />
                {streaming && (
                  <div className="absolute bottom-1.5 right-1.5 flex items-center gap-1 text-[10px] text-accent bg-accent/10 backdrop-blur px-1.5 py-0.5 rounded">
                    <Loader2 className="size-2.5 animate-spin" />
                    生成中
                  </div>
                )}
              </div>
              {error && (
                <p className="text-[10px] text-destructive mt-1">{error}</p>
              )}
            </div>

            {/* 底部操作 */}
            <div className="flex items-center gap-1.5 px-3 py-2 border-t border-border/60 bg-secondary/10">
              <Button
                variant="ghost"
                size="xs"
                onClick={handleClose}
                className="flex-1"
              >
                <X className="size-3" />
                取消
              </Button>
              <Button
                variant="gold"
                size="xs"
                onClick={handleAccept}
                disabled={!(edited || result) || streaming}
                className="flex-1"
              >
                <Check className="size-3" />
                接受改写
              </Button>
            </div>
          </div>
        )}
      </PopoverContent>
    </Popover>
  )
}
