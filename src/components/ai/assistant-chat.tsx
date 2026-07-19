import { useState, useRef, useEffect, useMemo } from "react"
import { useNavigate } from "react-router-dom"
import { useAIStore } from "@/store/ai-store"
import { useResumeStore } from "@/store/resume-store"
import { useChatHistoryStore, type ChatMessage } from "@/store/chat-history-store"
import { useChatTriggerStore, type ChatMessageMeta } from "@/store/chat-trigger-store"
import { useJDMatchStore } from "@/store/jd-match-store"
import { useApiKey } from "@/hooks/useApiKeyGuard"
import { buildChatPrompt } from "@/ai/prompts"
import {
  Sparkles,
  X,
  Send,
  Loader2,
  Trash2,
  Key,
  Settings,
  Heart,
  Search,
  Wand2,
  TrendingUp,
  Target,
  Lightbulb,
  Plus,
  History,
  MessageSquare,
  ChevronLeft,
  type LucideIcon,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/** 浮窗状态由 store 统一管理, 不再接受 props */

const QUICK_ACTIONS: Array<{ id: string; label: string; icon: LucideIcon; prompt: string }> = [
  {
    id: "first-impression",
    label: "第一印象",
    icon: Heart,
    prompt: "你作为招聘官, 30 秒看完这份简历, 你的第一印象是什么?",
  },
  {
    id: "strengths",
    label: "我的优势",
    icon: TrendingUp,
    prompt: "基于这份简历, 我最有竞争力的 3 个优势是什么?",
  },
  {
    id: "gaps",
    label: "差距在哪",
    icon: Search,
    prompt: "如果投大厂, 这份简历最明显的 3 个短板是什么?",
  },
  {
    id: "improve",
    label: "改写建议",
    icon: Wand2,
    prompt: "挑出 3 个最值得立即用 AI 改写的要点, 给我具体建议",
  },
  {
    id: "match",
    label: "怎么定方向",
    icon: Target,
    prompt: "根据我现在的情况, 给我 3 个适合的求职方向, 说说为什么",
  },
  {
    id: "interview",
    label: "面试预测",
    icon: Lightbulb,
    prompt: "面试官看完这份简历, 最可能问我的 3 个问题是什么? 我怎么准备?",
  },
]

const WELCOME_MESSAGE: ChatMessage = {
  id: "welcome",
  role: "assistant",
  content: `你好! 我是你的 AI 求职教练 👋

我已经看过你的简历了, 可以陪你:

- **找到亮点**: 帮你挖掘最有竞争力的优势
- **诊断短板**: 从招聘官视角看真实问题
- **改写建议**: 给出具体可执行的优化
- **面试预演**: 预测会被问什么、怎么答

直接问我, 或者点下面的快捷按钮开始 👇`,
  timestamp: Date.now(),
}

type View = "chat" | "history"

export function AssistantChat() {
  const navigate = useNavigate()
  const open = useChatTriggerStore((s) => s.open)
  const setOpen = useChatTriggerStore((s) => s.setOpen)
  const pendingMessage = useChatTriggerStore((s) => s.pendingMessage)
  const streamChat = useAIStore((s) => s.streamChat)
  const streaming = useAIStore((s) => s.streaming)
  const error = useAIStore((s) => s.error)
  const cancelStream = useAIStore((s) => s.cancel)
  const { hasKey } = useApiKey()
  const currentResume = useResumeStore((s) =>
    s.resumes.find((r) => r.id === s.currentId) ?? null,
  )

  const sessions = useChatHistoryStore((s) => s.sessions)
  const storeCurrentSessionId = useChatHistoryStore((s) => s.currentSessionId)
  const storeHydrated = useChatHistoryStore((s) => s.hydrated)
  const startSession = useChatHistoryStore((s) => s.startSession)
  const appendMessage = useChatHistoryStore((s) => s.appendMessage)
  const endSession = useChatHistoryStore((s) => s.endSession)
  const loadSession = useChatHistoryStore((s) => s.loadSession)
  const deleteSession = useChatHistoryStore((s) => s.deleteSession)
  const setCurrentSession = useChatHistoryStore((s) => s.setCurrentSession)

  const [view, setView] = useState<View>("chat")
  const [input, setInput] = useState("")
  // localMessages 是流式渲染的本地状态, 发送时会同时同步到 store。
  // 关键: 初始值从 store 读取 active session, 这样重新打开聊天能恢复上下文
  const [localMessages, setLocalMessages] = useState<ChatMessage[]>(() => {
    if (!storeHydrated) return [WELCOME_MESSAGE]
    const session = useChatHistoryStore
      .getState()
      .sessions.find((s) => s.id === useChatHistoryStore.getState().currentSessionId)
    if (session && session.messages.length > 0) {
      return [WELCOME_MESSAGE, ...session.messages]
    }
    return [WELCOME_MESSAGE]
  })
  const scrollRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  // 自动滚动
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [localMessages])

  // 待发消息: 来自内联入口 (QuickAsk / OptimizePanel 的分析按钮等)。
  // 用 store 的原子取走 takePending (读+清空一次完成),
  // 这样无论 StrictMode 双调用还是 effect 复跑, 只有第一次能拿到非空 msg;
  // 拿到后立刻 send, 不用 timer/cleanup 取消, 不再有时序吞发送。
  useEffect(() => {
    const msg = useChatTriggerStore.getState().takePending()
    const meta = useChatTriggerStore.getState().takePendingMeta()
    if (!open || !msg) return
    void send(msg.trim(), meta ?? undefined)
    // 依赖 pendingMessage 触发: pending 变了的重发不会拿到 (已清空), 安全
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingMessage, open])

  // 关闭时持久化
  useEffect(() => {
    if (!open) {
      endSession()
    }
  }, [open, endSession])

  // 加载历史 session
  const handleLoadSession = (id: string) => {
    const session = sessions.find((s) => s.id === id)
    if (!session) return
    loadSession(id) // 同步到 store, 下次重开会恢复
    setLocalMessages([WELCOME_MESSAGE, ...session.messages])
    setView("chat")
  }

  // 新对话
  const handleNewChat = () => {
    setCurrentSession(null) // store + 持久化
    setLocalMessages([WELCOME_MESSAGE])
    setView("chat")
  }

  const send = async (text: string, meta?: ChatMessageMeta) => {
    const trimmed = text.trim()
    if (!trimmed || streaming) return
    if (!hasKey) {
      navigate("/settings")
      return
    }

    // 确保有 active session
    let sessionId = storeCurrentSessionId
    if (!sessionId) {
      sessionId = startSession({
        resumeId: currentResume?.id,
        resumeName: currentResume?.name,
      })
      // startSession 已经设置了 currentSessionId
    }

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: trimmed,
      timestamp: Date.now(),
    }
    const assistantId = crypto.randomUUID()
    setLocalMessages((prev) => [
      ...prev,
      userMsg,
      { id: assistantId, role: "assistant", content: "", streaming: true, timestamp: Date.now() },
    ])
    setInput("")

    // 持久化 user 消息
    appendMessage(sessionId, { role: "user", content: trimmed })
    try {
      // 从 store 拿历史 (避免闭包问题)
      const state = useChatHistoryStore.getState()
      const currentSession = state.sessions.find((s) => s.id === sessionId)
      const history =
        currentSession?.messages
          .filter((m) => m.id !== userMsg.id)
          .map((m) => ({ role: m.role, content: m.content })) ?? []

      const prompt = buildChatPrompt(currentResume, history, trimmed)
      let full = ""
      for await (const chunk of streamChat(prompt)) {
        full += chunk
        setLocalMessages((prev) =>
          prev.map((m) => (m.id === assistantId ? { ...m, content: full } : m)),
        )
      }
      setLocalMessages((prev) =>
        prev.map((m) => (m.id === assistantId ? { ...m, streaming: false } : m)),
      )
      // 持久化 assistant 消息
      appendMessage(sessionId, { role: "assistant", content: full, streaming: false })

      // JD 匹配结果自动沉淀
      if (meta?.action === "jd_match" && currentResume && full) {
        useJDMatchStore.getState().saveMatch({
          jdText: trimmed,
          resumeId: currentResume.id,
          resumeName: currentResume.name,
          matchSummary: full,
        })
      }
    } catch (e) {
      setLocalMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? { ...m, content: m.content + "\n\n(生成中断, 请重试)", streaming: false }
            : m,
        ),
      )
      appendMessage(sessionId, { role: "assistant", content: "(生成中断, 请重试)" })
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      send(input)
    }
  }

  const handleQuickAction = (action: (typeof QUICK_ACTIONS)[number]) => {
    send(action.prompt)
  }

  const handleClose = () => {
    setOpen(false)
  }

  if (!open) return null

  return (
    <div
      className="fixed bottom-4 right-4 z-50 w-[480px] max-w-[calc(100vw-2rem)] h-[640px] max-h-[calc(100vh-2rem)] bg-card border border-border/80 rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-fade-up"
      role="dialog"
      aria-label="AI 求职教练"
    >
      {/* 头部 */}
      <div className="flex items-center gap-2 px-4 py-3 border-b border-border/60 bg-gradient-to-r from-card to-secondary/30 shrink-0">
        {view === "history" ? (
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={() => setView("chat")}
            title="返回对话"
          >
            <ChevronLeft className="size-3.5" />
          </Button>
        ) : (
          <div className="size-8 rounded-full bg-gradient-to-br from-accent to-primary flex items-center justify-center shrink-0">
            <Sparkles className="size-4 text-white" strokeWidth={2.2} />
          </div>
        )}
        <div className="flex-1 min-w-0">
          <div className="text-sm font-semibold flex items-center gap-1.5">
            {view === "history" ? "对话历史" : "AI 求职教练"}
            {view === "chat" && (
              <span className="size-1.5 rounded-full bg-success animate-pulse" />
            )}
            {view === "chat" && (
              <span className="text-[10px] text-success font-normal">在线</span>
            )}
          </div>
          <div className="text-[10px] text-muted-foreground truncate">
            {view === "history"
              ? `${sessions.length} 个历史对话`
              : (currentResume?.name ?? "未关联简历") + " · 实时对话"}
          </div>
        </div>
        {view === "chat" && (
          <>
            <Button
              variant="ghost"
              size="icon-xs"
              onClick={handleNewChat}
              title="新对话"
            >
              <Plus className="size-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon-xs"
              onClick={() => setView("history")}
              title="对话历史"
            >
              <History className="size-3" />
            </Button>
          </>
        )}
        <Button variant="ghost" size="icon-xs" onClick={handleClose} title="关闭">
          <X className="size-3.5" />
        </Button>
      </div>

      {/* === 历史视图 === */}
      {view === "history" && (
        <HistoryList
          sessions={sessions}
          currentSessionId={storeCurrentSessionId}
          onLoad={handleLoadSession}
          onDelete={(id) => {
            deleteSession(id)
            // store 的 deleteSession 内部已经处理了 currentSessionId 重置
          }}
        />
      )}

      {/* === 对话视图 === */}
      {view === "chat" && (
        <>
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
            {localMessages.map((m) => (
              <MessageBubble key={m.id} message={m} />
            ))}
            {error && !error.includes("API Key") && (
              <div className="text-xs text-destructive bg-destructive/10 px-3 py-2 rounded-lg">
                {error}
              </div>
            )}
          </div>

          {!hasKey && (
            <div className="mx-3 mb-2 rounded-lg border border-accent/30 bg-accent/5 p-3 flex items-start gap-2.5 shrink-0">
              <div className="size-7 rounded-md bg-accent/15 text-accent flex items-center justify-center shrink-0">
                <Key className="size-3.5" />
              </div>
              <div className="flex-1">
                <div className="text-sm font-semibold">还未配置 AI</div>
                <p className="text-[11px] text-muted-foreground mt-0.5 leading-relaxed">
                  配置 API Key 后即可与 AI 教练对话
                </p>
                <button
                  onClick={() => { navigate("/settings"); setOpen(false) }}
                  className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-accent hover:text-accent/80"
                >
                  <Settings className="size-3" />
                  前往设置
                </button>
              </div>
            </div>
          )}

          {localMessages.length <= 1 && (
            <div className="px-4 pb-3 shrink-0">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                试试这些
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {QUICK_ACTIONS.slice(0, 6).map((a) => (
                  <button
                    key={a.id}
                    onClick={() => handleQuickAction(a)}
                    disabled={streaming}
                    className="flex flex-col items-center gap-1 p-2 rounded-lg border border-border/60 hover:border-accent/40 hover:bg-accent/5 transition-colors text-center disabled:opacity-50"
                  >
                    <a.icon className="size-3.5 text-accent" />
                    <span className="text-[10px] text-foreground/80 leading-tight">
                      {a.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="border-t border-border/60 p-3 shrink-0 bg-background">
            <div className="flex items-end gap-2">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="问点什么... (Enter 发送, Shift+Enter 换行)"
                rows={1}
                className="flex-1 resize-none rounded-lg border border-input bg-background px-3 py-2 text-sm focus:border-ring focus:ring-[3px] focus:ring-ring/30 outline-none max-h-24"
                style={{ minHeight: "36px" }}
                onInput={(e) => {
                  const target = e.target as HTMLTextAreaElement
                  target.style.height = "auto"
                  target.style.height = Math.min(target.scrollHeight, 96) + "px"
                }}
              />
              {streaming ? (
                <Button size="icon" variant="outline" onClick={cancelStream} title="停止生成">
                  <X className="size-4" />
                </Button>
              ) : (
                <Button
                  size="icon"
                  variant="gold"
                  onClick={() => send(input)}
                  disabled={!input.trim()}
                  title="发送"
                >
                  <Send className="size-4" />
                </Button>
              )}
            </div>
            <p className="text-[10px] text-muted-foreground/60 mt-1.5 px-1">
              AI 输出仅供参考 · 对话会自动保存, 刷新不丢失
            </p>
          </div>
        </>
      )}
    </div>
  )
}

function HistoryList({
  sessions,
  currentSessionId,
  onLoad,
  onDelete,
}: {
  sessions: ReturnType<typeof useChatHistoryStore.getState>["sessions"]
  currentSessionId: string | null
  onLoad: (id: string) => void
  onDelete: (id: string) => void
}) {
  const [search, setSearch] = useState("")
  const filtered = useMemo(() => {
    if (!search) return sessions
    const q = search.toLowerCase()
    return sessions.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.resumeName?.toLowerCase().includes(q) ||
        s.messages.some((m) => m.content.toLowerCase().includes(q)),
    )
  }, [sessions, search])

  if (sessions.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-center px-6">
        <div className="size-12 rounded-full bg-secondary/60 flex items-center justify-center mb-3">
          <MessageSquare className="size-5 text-muted-foreground/50" />
        </div>
        <p className="text-sm font-medium text-foreground/80">还没有对话记录</p>
        <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
          试试问 AI 教练, 对话会自动保存并可回看
        </p>
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-y-auto p-2">
      <div className="px-2 pb-2">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="搜索对话..."
          className="w-full h-8 px-3 rounded-lg border border-input bg-background text-sm focus:border-ring focus:ring-2 focus:ring-ring/20 outline-none"
        />
      </div>
      {filtered.length === 0 ? (
        <div className="px-4 py-8 text-center text-xs text-muted-foreground">
          没找到 "{search}" 相关对话
        </div>
      ) : (
        <div className="space-y-1">
          {filtered.map((s) => {
            const firstUserMsg = s.messages.find((m) => m.role === "user")
            const preview = firstUserMsg?.content.slice(0, 60) ?? ""
            const isActive = s.id === currentSessionId
            return (
              <div
                key={s.id}
                className={cn(
                  "group rounded-lg border p-3 hover:border-accent/40 hover:bg-accent/5 transition-colors cursor-pointer",
                  isActive ? "border-accent/40 bg-accent/5" : "border-border/60",
                )}
                onClick={() => onLoad(s.id)}
              >
                <div className="flex items-start gap-2">
                  <div className="size-7 rounded-md bg-accent/10 text-accent flex items-center justify-center shrink-0 mt-0.5">
                    <MessageSquare className="size-3.5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-foreground truncate">
                      {s.title}
                    </div>
                    {preview && (
                      <div className="text-[11px] text-muted-foreground truncate mt-0.5">
                        {preview}
                      </div>
                    )}
                    <div className="flex items-center gap-2 mt-1 text-[10px] text-muted-foreground/70">
                      <span>{formatTime(s.updatedAt)}</span>
                      {s.resumeName && (
                        <>
                          <span>·</span>
                          <span className="truncate">{s.resumeName}</span>
                        </>
                      )}
                      <span>·</span>
                      <span>{s.messages.length} 条</span>
                    </div>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      if (confirm("删除此对话?")) onDelete(s.id)
                    }}
                    className="opacity-0 group-hover:opacity-100 transition-opacity size-6 flex items-center justify-center rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive"
                    title="删除"
                  >
                    <Trash2 className="size-3" />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

function formatTime(ts: number): string {
  const d = new Date(ts)
  const now = new Date()
  const sameDay = d.toDateString() === now.toDateString()
  if (sameDay) {
    return d.toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit", hour12: false })
  }
  const dayDiff = Math.floor((now.getTime() - ts) / 86400000)
  if (dayDiff < 7) {
    return `${dayDiff} 天前`
  }
  return d.toLocaleDateString("zh-CN", { month: "numeric", day: "numeric" })
}

function MessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === "user"
  if (isUser) {
    return (
      <div className="flex justify-end animate-fade-up">
        <div className="max-w-[85%] flex flex-col items-end gap-0.5">
          <div className="bg-primary text-primary-foreground rounded-2xl rounded-tr-sm px-3.5 py-2 text-sm leading-relaxed">
            {message.content}
          </div>
          <span className="text-[10px] text-muted-foreground/60 px-1">
            {formatTime(message.timestamp)}
          </span>
        </div>
      </div>
    )
  }
  return (
    <div className="flex gap-2 animate-fade-up">
      <div className="size-6 rounded-full bg-gradient-to-br from-accent to-primary flex items-center justify-center shrink-0 mt-1">
        <Sparkles className="size-3 text-white" strokeWidth={2.5} />
      </div>
      <div className="max-w-[85%] flex flex-col gap-0.5">
        <div className="bg-secondary/50 rounded-2xl rounded-tl-sm px-3.5 py-2 text-sm leading-relaxed text-foreground/90">
          {message.streaming && !message.content ? (
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <Loader2 className="size-3 animate-spin" />
              <span className="text-xs">思考中...</span>
            </div>
          ) : (
            <FormattedText text={message.content} />
          )}
          {message.streaming && message.content && (
            <span className="inline-block size-1.5 rounded-full bg-accent ml-0.5 animate-pulse" />
          )}
        </div>
        {!message.streaming && message.id !== "welcome" && (
          <span className="text-[10px] text-muted-foreground/60 px-1">
            {formatTime(message.timestamp)}
          </span>
        )}
      </div>
    </div>
  )
}

function FormattedText({ text }: { text: string }) {
  if (!text) return null
  const lines = text.split("\n")
  return (
    <div className="space-y-1.5">
      {lines.map((line, i) => {
        if (!line.trim()) return <div key={i} className="h-1" />
        const parts = line.split(/(\*\*[^*]+\*\*)/g)
        return (
          <div key={i} className="leading-relaxed">
            {parts.map((part, j) => {
              if (part.startsWith("**") && part.endsWith("**")) {
                return (
                  <strong key={j} className="font-semibold text-foreground">
                    {part.slice(2, -2)}
                  </strong>
                )
              }
              return <span key={j}>{part}</span>
            })}
          </div>
        )
      })}
    </div>
  )
}
