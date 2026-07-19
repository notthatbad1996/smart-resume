import { lazy, Suspense } from "react"
import { Sparkles, X, MessageCircle, Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { useChatTriggerStore } from "@/store/chat-trigger-store"

// 懒加载 AI 教练对话窗, 避免进入首屏包体
const AssistantChat = lazy(() =>
  import("./assistant-chat").then((m) => ({ default: m.AssistantChat })),
)

export function FloatingAIButton({ className }: { className?: string }) {
  const open = useChatTriggerStore((s) => s.open)
  const setOpen = useChatTriggerStore((s) => s.setOpen)
  const openChat = useChatTriggerStore((s) => s.openChat)

  const handleClick = () => {
    if (open) setOpen(false)
    else openChat()
  }

  return (
    <>
      {/* 浮动按钮 */}
      <button
        onClick={handleClick}
        className={cn(
          "fixed bottom-6 right-6 z-40 size-14 rounded-full bg-gradient-to-br from-accent via-accent to-primary text-white shadow-lg hover:shadow-xl transition-all hover:scale-105 active:scale-95 flex items-center justify-center group",
          className,
        )}
        title={open ? "关闭 AI 教练" : "打开 AI 教练"}
        aria-label={open ? "关闭 AI 教练" : "打开 AI 教练"}
        aria-expanded={open}
      >
        {open ? (
          <X className="size-5" />
        ) : (
          <>
            <MessageCircle className="size-5 group-hover:hidden" />
            <Sparkles className="size-5 hidden group-hover:block" />
          </>
        )}
        {/* 仅浮窗关闭时显示在线提示 */}
        {!open && (
          <span className="absolute -top-1 -right-1 size-3.5 rounded-full bg-success border-2 border-background flex items-center justify-center">
            <span className="text-[8px] font-bold text-white">AI</span>
          </span>
        )}
      </button>

      {open && (
        <Suspense
          fallback={
            <div className="fixed bottom-4 right-4 z-50 w-[480px] max-w-[calc(100vw-2rem)] h-[640px] max-h-[calc(100vh-2rem)] bg-card border border-border/80 rounded-2xl shadow-2xl flex items-center justify-center text-muted-foreground">
              <div className="flex flex-col items-center gap-2">
                <Loader2 className="size-5 animate-spin text-accent" />
                <span className="text-xs">正在召唤 AI 教练…</span>
              </div>
            </div>
          }
        >
          <AssistantChat />
        </Suspense>
      )}
    </>
  )
}