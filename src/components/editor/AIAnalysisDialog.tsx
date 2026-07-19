import { useState, useEffect, useCallback, useRef } from "react"
import { useNavigate } from "react-router-dom"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { MiniMarkdown } from "@/components/app/mini-markdown"
import { useAIStore } from "@/store/ai-store"
import { useSettingsStore } from "@/store/settings-store"
import { useResumeStore } from "@/store/resume-store"
import {
  Loader2,
  Copy,
  Sparkles,
  X,
  History,
  BookmarkPlus,
  ChevronDown,
  Check,
  Key,
  Settings,
  RefreshCw,
} from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

interface AIAnalysisDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  inputLabel?: string
  inputPlaceholder?: string
  needsInput?: boolean
  promptBuilder: (input: string) => string
  onAccept?: (result: string) => void
  acceptLabel?: string
  /** AI 活动类型 (用于记录) */
  activityType?:
    | "jd_analysis"
    | "score"
    | "custom_version"
    | "insight"
  /** 自动预填上次输入 (用于 JD 类) */
  prefillFromLast?: boolean
}

export function AIAnalysisDialog({
  open,
  onOpenChange,
  title,
  description,
  inputLabel,
  inputPlaceholder,
  needsInput,
  promptBuilder,
  onAccept,
  acceptLabel = "接受",
  activityType,
  prefillFromLast,
}: AIAnalysisDialogProps) {
  const [input, setInput] = useState("")
  const [result, setResult] = useState("")
  const [started, setStarted] = useState(false)
  const [showHistory, setShowHistory] = useState(false)
  const navigate = useNavigate()
  const streamChat = useAIStore((s) => s.streamChat)
  const cancel = useAIStore((s) => s.cancel)
  const streaming = useAIStore((s) => s.streaming)
  const error = useAIStore((s) => s.error)
  const apiKey = useSettingsStore((s) => s.apiKeys[s.provider])
  const providerName = useSettingsStore((s) => s.provider)
  const hasApiKey = !!apiKey
  const lastJd = useSettingsStore((s) => s.lastJd)
  const jdHistory = useSettingsStore((s) => s.jdHistory)
  const setLastJd = useSettingsStore((s) => s.setLastJd)
  const saveJd = useSettingsStore((s) => s.saveJd)
  const pendingRef = useRef(false)

  // 统一的流式运行: 自动启动与手动开始都走这里, 保证“完成 → 记录活动”闭环
  const run = useCallback(
    async (promptInput: string) => {
      if (pendingRef.current) return
      pendingRef.current = true
      setStarted(true)
      setResult("")
      const rid = useResumeStore.getState().currentId ?? ""
      let res = ""
      try {
        for await (const chunk of streamChat(promptBuilder(promptInput))) {
          res += chunk
          setResult(res)
        }
      } catch {
        // error already set in store
      } finally {
        pendingRef.current = false
      }
    },
    [activityType, needsInput, promptBuilder, streamChat, title],
  )

  // 打开时: 重置 + 预填 + 自动启动 (无输入且已配 Key)
  useEffect(() => {
    if (!open) {
      setInput("")
      setResult("")
      setStarted(false)
      setShowHistory(false)
      pendingRef.current = false
      return
    }
    if (prefillFromLast && lastJd && !input) {
      setInput(lastJd)
    }
    if (needsInput || !hasApiKey) return
    run("")
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const startAnalysis = () => {
    if (!hasApiKey) {
      navigate("/settings")
      onOpenChange(false)
      return
    }
    if (prefillFromLast && input) {
      setLastJd(input).catch(() => {})
    }
    run(input)
  }

  const regenerate = () => {
    run(needsInput ? input : "")
  }

  const handleSaveJd = () => {
    if (input.trim()) {
      saveJd(input, input.slice(0, 30) + (input.length > 30 ? "..." : ""))
      toast.success("JD 已保存, 下次可直接调用")
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span className="size-7 rounded-lg bg-accent/10 flex items-center justify-center">
              <Sparkles className="size-3.5 text-accent" />
            </span>
            {title}
          </DialogTitle>
          {description && <p className="text-sm text-muted-foreground mt-1">{description}</p>}
        </DialogHeader>

        {!hasApiKey && (
          <div className="rounded-xl border border-accent/30 bg-accent/5 p-4 flex items-start gap-3">
            <Key className="size-4 text-accent shrink-0 mt-0.5" />
            <div className="flex-1">
              <div className="text-sm font-semibold">还未配置 AI</div>
              <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                AI 能力需要 API Key。所有设置本地保存、不会上传, 支持任意 OpenAI 兼容端点
                (当前提供商: <code className="font-mono">{providerName}</code>)。
              </p>
              <div className="flex gap-2 mt-3">
                <Button size="sm" variant="gold" onClick={() => { navigate("/settings"); onOpenChange(false) }}>
                  <Settings className="size-3.5" />
                  前往设置
                </Button>
                <Button size="sm" variant="ghost" onClick={() => onOpenChange(false)}>
                  以后再说
                </Button>
              </div>
            </div>
          </div>
        )}

        {hasApiKey && needsInput && !started && (
          <div className="space-y-3">
            {prefillFromLast && jdHistory.length > 0 && (
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <button
                  onClick={() => setShowHistory(!showHistory)}
                  className="inline-flex items-center gap-1 hover:text-foreground transition-colors"
                >
                  <History className="size-3" />
                  历史 JD ({jdHistory.length})
                  <ChevronDown
                    className={cn(
                      "size-3 transition-transform",
                      showHistory && "rotate-180",
                    )}
                  />
                </button>
                {input && input !== lastJd && (
                  <button
                    onClick={handleSaveJd}
                    className="inline-flex items-center gap-1 hover:text-foreground transition-colors text-accent"
                  >
                    <BookmarkPlus className="size-3" />
                    保存当前
                  </button>
                )}
              </div>
            )}
            {showHistory && jdHistory.length > 0 && (
              <div className="rounded-lg border border-border/60 bg-secondary/20 p-1.5 space-y-0.5">
                {jdHistory.slice(0, 5).map((j) => (
                  <button
                    key={j.id}
                    onClick={() => {
                      setInput(j.text)
                      setShowHistory(false)
                    }}
                    className="w-full flex items-center gap-2 px-2 py-1.5 rounded text-left text-xs hover:bg-secondary/60 transition-colors"
                  >
                    <span className="flex-1 truncate text-foreground/80">{j.text}</span>
                    <span className="text-[10px] text-muted-foreground/60 shrink-0 font-mono">
                      {new Date(j.savedAt).toLocaleDateString("zh-CN", { month: "numeric", day: "numeric" })}
                    </span>
                  </button>
                ))}
              </div>
            )}
            {inputLabel && <Label className="text-xs uppercase tracking-wider text-muted-foreground">{inputLabel}</Label>}
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              rows={8}
              placeholder={inputPlaceholder}
              className="font-mono text-sm"
            />
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground">
                支持任意长度, 越详细分析越精准
              </p>
              <Button variant="gold" onClick={startAnalysis} disabled={!input.trim() || streaming}>
                {streaming ? (
                  <>
                    <Loader2 className="size-3.5 animate-spin" />
                    生成中…
                  </>
                ) : (
                  <>
                    <Sparkles className="size-3.5" />
                    开始分析
                  </>
                )}
              </Button>
            </div>
          </div>
        )}

        {hasApiKey && (started || !needsInput) && (
          <div className="space-y-2">
            {streaming && !result && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground py-3">
                <Loader2 className="size-3.5 animate-spin text-accent" />
                AI 正在思考…
              </div>
            )}
            {onAccept ? (
              // 需要后续解析 / 编辑的结果 (如多版本 JSON) 保持可编辑原文
              <div className="relative">
                <Textarea
                  value={result}
                  onChange={(e) => setResult(e.target.value)}
                  rows={14}
                  className="text-sm leading-relaxed resize-y font-mono"
                  placeholder={error || "等待 AI 输出…"}
                />
                {streaming && result && (
                  <div className="absolute bottom-3 right-3 flex items-center gap-1.5 text-[11px] text-muted-foreground bg-card/80 backdrop-blur px-2 py-1 rounded">
                    <span className="size-1.5 rounded-full bg-accent animate-pulse" />
                    流式输出中
                  </div>
                )}
              </div>
            ) : (
              // 呕设类结果 (体检 / 招聘官 / JD 匹配) 渲染为带排版的报告
              <div className="relative rounded-lg border border-border/60 bg-secondary/20 max-h-[55vh] overflow-y-auto p-4">
                {result ? (
                  <MiniMarkdown text={result} />
                ) : (
                  !streaming && (
                    <p className="text-sm text-muted-foreground">{error || "等待 AI 输出…"}</p>
                  )
                )}
                {streaming && result && (
                  <div className="sticky bottom-2 float-right flex items-center gap-1.5 text-[11px] text-muted-foreground bg-card/80 backdrop-blur px-2 py-1 rounded">
                    <span className="size-1.5 rounded-full bg-accent animate-pulse" />
                    流式输出中
                  </div>
                )}
              </div>
            )}
            {error && <p className="text-xs text-destructive">{error}</p>}
            {result && !streaming && onAccept && (
              <div className="flex items-center gap-1.5 text-[10px] text-sage">
                <Check className="size-3" />
                结果已生成, 点击下方“接受”应用到简历
              </div>
            )}
          </div>
        )}

        <DialogFooter className="gap-2">
          {streaming ? (
            <Button variant="outline" onClick={cancel} className="flex-1 sm:flex-none">
              <X className="size-3.5" />
              停止生成
            </Button>
          ) : (
            <>
              {result && !onAccept && (
                <Button variant="ghost" onClick={regenerate} className="flex-1 sm:flex-none">
                  <RefreshCw className="size-3.5" />
                  重新生成
                </Button>
              )}
              <span className="text-xs text-muted-foreground flex-1 self-center hidden sm:inline">
                {result ? "结果已生成" : ""}
              </span>
            </>
          )}
          {result && !streaming && (
            <Button
              variant="outline"
              onClick={() => {
                navigator.clipboard?.writeText(result)
                toast.success("已复制到剪贴板")
                if (!onAccept) onOpenChange(false)
              }}
            >
              <Copy className="size-3.5" />
              {onAccept ? "复制" : "复制并关闭"}
            </Button>
          )}
          {onAccept && result && !streaming && (
            <Button
              variant="gold"
              onClick={() => {
                onAccept(result)
                onOpenChange(false)
              }}
            >
              {acceptLabel}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
