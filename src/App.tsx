import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom"
import { useEffect, useState, lazy, Suspense } from "react"
import { DndProvider } from "react-dnd"
import { HTML5Backend } from "react-dnd-html5-backend"
import { AppLayout } from "./components/layout/AppLayout"
import { ErrorBoundary } from "./components/ErrorBoundary"
import { useResumeStore, flushPersistAll } from "./store/resume-store"
import { useSettingsStore } from "./store/settings-store"
import { useChatHistoryStore, flushChatHistory } from "./store/chat-history-store"
import { useJDMatchStore } from "./store/jd-match-store"
import { OnboardingModal, shouldShowOnboarding } from "./components/app/onboarding-modal"
import { Toaster } from "sonner"
import { Sparkles } from "lucide-react"
import { TooltipProvider } from "@/components/ui/tooltip"

// 路由级懒加载, 拆分首屏包体
const DashboardPage = lazy(() =>
  import("./pages/DashboardPage").then((m) => ({ default: m.DashboardPage })),
)
const EditorPage = lazy(() =>
  import("./pages/EditorPage").then((m) => ({ default: m.EditorPage })),
)
const PreviewPage = lazy(() =>
  import("./pages/PreviewPage").then((m) => ({ default: m.PreviewPage })),
)
const SettingsPage = lazy(() =>
  import("./pages/SettingsPage").then((m) => ({ default: m.SettingsPage })),
)

function RouteFallback() {
  return (
    <div className="h-full flex items-center justify-center">
      <div className="text-center space-y-3">
        <div className="size-9 rounded-xl bg-gradient-to-br from-primary to-accent mx-auto flex items-center justify-center animate-pulse">
          <Sparkles className="size-4 text-primary-foreground" />
        </div>
        <p className="text-sm text-muted-foreground">加载中…</p>
      </div>
    </div>
  )
}

function HydrateGate({ children }: { children: React.ReactNode }) {
  const hydrateResumes = useResumeStore((s) => s.hydrate)
  const hydrateSettings = useSettingsStore((s) => s.hydrate)
  const hydrateChatHistory = useChatHistoryStore((s) => s.hydrate)
  const hydratedJd = useJDMatchStore((s) => s.hydrated)
  const hydrateJdMatch = useJDMatchStore((s) => s.hydrate)
  const hydrated = useSettingsStore((s) => s.hydrated)
  const hydrated2 = useResumeStore((s) => s.loading === false)
  const [showOnboarding, setShowOnboarding] = useState(false)
  const addResume = useResumeStore((s) => s.addResume)

  useEffect(() => {
    hydrateResumes()
    hydrateSettings()
    hydrateChatHistory()
    hydrateJdMatch()
    // 预加载首屏路由 DashboardPage 的代码块
    import("./pages/DashboardPage")
  }, [hydrateResumes, hydrateSettings, hydrateChatHistory, hydrateJdMatch])

  useEffect(() => {
    const beforeUnloadHandler = (e: BeforeUnloadEvent) => {
      e.preventDefault()
    }
    window.addEventListener("beforeunload", beforeUnloadHandler)
    // 页面前的最重要的: 同步 flush 聊天记录 (IndexedDB 是异步的, unload 事件中尽快写)
    const flushHandler = () => {
      flushChatHistory(useChatHistoryStore.getState)
      flushPersistAll()
    }
    window.addEventListener("pagehide", flushHandler)
    window.addEventListener("beforeunload", flushHandler)
    return () => {
      window.removeEventListener("beforeunload", beforeUnloadHandler)
      window.removeEventListener("pagehide", flushHandler)
      window.removeEventListener("beforeunload", flushHandler)
      // 组件卸载时也 flush (SPA 内部跳转)
      flushChatHistory(useChatHistoryStore.getState)
      flushPersistAll()
    }
  }, [])

  // 检测首次访问 + 数据加载完成
  useEffect(() => {
    if (hydrated && hydrated2 && shouldShowOnboarding()) {
      // 短延迟,让用户先看到首屏
      const t = setTimeout(() => setShowOnboarding(true), 500)
      return () => clearTimeout(t)
    }
  }, [hydrated, hydrated2])

  if (!hydrated || !hydrated2) {
    return (
      <div className="h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-3">
          <div className="size-10 rounded-xl bg-gradient-to-br from-primary to-accent mx-auto flex items-center justify-center">
            <Sparkles className="size-5 text-primary-foreground" />
          </div>
          <p className="text-sm text-muted-foreground">加载中…</p>
        </div>
      </div>
    )
  }
  return (
    <>
      {children}
      <OnboardingModal
        open={showOnboarding}
        onOpenChange={setShowOnboarding}
        onGenerateClick={() => {
          // navigate via window to avoid circular dep
          window.location.href = "/?openGenerate=1"
        }}
        onNewClick={() => {
          const id = crypto.randomUUID()
          const now = new Date().toISOString()
          addResume({
            id,
            name: "新简历",
            sections: [
              {
                kind: "basic",
                title: "基本信息",
                fields: { name: "", title: "", email: "", phone: "", location: "", links: [], summary: "" },
              },
              { kind: "experience", title: "工作经历", items: [] },
              { kind: "education", title: "教育背景", items: [] },
              { kind: "skill", title: "技能", items: [] },
            ],
            meta: { templateId: "classic", createdAt: now, updatedAt: now },
          })
          setTimeout(() => (window.location.href = `/editor/${id}`), 0)
        }}
      />
      <Toaster
        position="bottom-right"
        toastOptions={{
          classNames: {
            toast: "rounded-lg border-border/60 shadow-lg",
            title: "text-sm font-medium",
            description: "text-xs text-muted-foreground",
            actionButton: "bg-primary text-primary-foreground",
          },
        }}
      />
    </>
  )
}

export default function App() {
  return (
    <ErrorBoundary>
      <TooltipProvider delay={300}>
      <DndProvider backend={HTML5Backend}>
        <BrowserRouter>
          <HydrateGate>
            <Suspense fallback={<RouteFallback />}>
              <Routes>
                <Route element={<AppLayout />}>
                  <Route path="/" element={<DashboardPage />} />
                  <Route path="/editor" element={<Navigate to="/" replace />} />
                  <Route path="/editor/:id" element={<EditorPage />} />
                  <Route path="/preview" element={<PreviewPage />} />
                  <Route path="/preview/:id" element={<PreviewPage />} />
                  <Route path="/settings" element={<SettingsPage />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Route>
              </Routes>
            </Suspense>
          </HydrateGate>
        </BrowserRouter>
      </DndProvider>
      </TooltipProvider>
    </ErrorBoundary>
  )
}