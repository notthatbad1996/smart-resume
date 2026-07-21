import { useEffect, useState } from "react"
import { Outlet, NavLink, useLocation } from "react-router-dom"
import { useThemeStore } from "@/store/theme-store"
import {
  Settings,
  Moon,
  Sun,
  Sparkles,
  Search,
} from "lucide-react"
import { useNavigate } from "react-router-dom"
import { CommandPalette } from "@/components/app/command-palette"
import { FloatingAIButton } from "@/components/ai/floating-ai-button"
import { SHORTCUTS, shortcutText } from "@/lib/shortcuts"

export function AppLayout() {
  useLocation()
  const navigate = useNavigate()
  const dark = useThemeStore((s) => s.dark)
  const toggleTheme = useThemeStore((s) => s.toggle)
  const [paletteOpen, setPaletteOpen] = useState(false)

  // 首次挂载时确保 DOM 已同步 (main.tsx 已 init, 这里幂等)
  useEffect(() => {
    useThemeStore.getState().init()
    // 仅当用户未显式选择主题时, 跟随系统主题变化
    const mq = window.matchMedia?.("(prefers-color-scheme: dark)")
    const onChange = (e: MediaQueryListEvent) => {
      const explicit = localStorage.getItem("theme")
      if (explicit !== "dark" && explicit !== "light") {
        useThemeStore.getState().set(e.matches)
      }
    }
    mq?.addEventListener?.("change", onChange)
    return () => mq?.removeEventListener?.("change", onChange)
  }, [])

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault()
        setPaletteOpen((v) => !v)
      }
    }
    window.addEventListener("keydown", handler)
    return () => window.removeEventListener("keydown", handler)
  }, [])

  return (
    <div className="h-screen bg-background text-foreground flex flex-col">
      {/* === 顶部导航栏 === */}
      <header className="h-12 shrink-0 border-b border-border/60 bg-background/80 backdrop-blur-md flex items-center px-3 sm:px-4 gap-2 sm:gap-4 sticky top-0 z-30">
        {/* Logo */}
        <NavLink
          to="/"
          className="flex items-center gap-2 pr-2 sm:pr-4 border-r border-border/60 h-full"
        >
          <div className="size-7 rounded-lg bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center shadow-sm shrink-0">
            <Sparkles className="size-4 text-primary-foreground" strokeWidth={2.4} />
          </div>
          <span className="font-display text-base hidden sm:inline text-foreground">
            Smart Resume
          </span>
        </NavLink>

        <div className="flex-1" />

        {/* 隐私标签 */}
        <div className="hidden sm:inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-[10px] font-medium text-sage/80 bg-sage/10 border border-sage/20 mr-1">
          <span className="size-2 rounded-full bg-sage animate-pulse-ring" />
          本地储存
        </div>

        {/* 右侧操作 */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => setPaletteOpen(true)}
            className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md border border-border/60 bg-secondary/30 hover:bg-secondary/60 text-[11px] text-muted-foreground transition-colors"
            title={`打开命令面板 (${shortcutText(SHORTCUTS.SEARCH)})`}
          >
            <Search className="size-3" />
            <span className="hidden lg:inline">搜索</span>
            <kbd className="hidden lg:inline-block text-[9px] font-mono bg-background border border-border/80 px-1 rounded">
              {shortcutText(SHORTCUTS.SEARCH)}
            </kbd>
          </button>
          <button
            onClick={toggleTheme}
            className="inline-flex items-center justify-center size-8 rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-colors"
            title={dark ? "切换浅色" : "切换深色"}
            aria-label={dark ? "切换浅色模式" : "切换深色模式"}
            aria-pressed={dark}
          >
            {dark ? <Sun className="size-3.5" /> : <Moon className="size-3.5" />}
          </button>
          <button
            onClick={() => navigate("/settings")}
            className="inline-flex items-center justify-center size-8 rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-colors"
            title="设置"
            aria-label="设置"
          >
            <Settings className="size-3.5" />
          </button>
        </div>
      </header>

      {/* === 主内容 === */}
      <main className="flex-1 overflow-auto bg-cream/30">
        <Outlet />
      </main>

      <CommandPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        onOpenGenerate={() => { /* 在 EditorPage 中处理 */ }}
      />

      {/* 浮动 AI 教练按钮 - 任何页面都能召唤 */}
      <FloatingAIButton />
    </div>
  )
}
