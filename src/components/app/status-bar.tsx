import { useMemo } from "react"
import { Check, Loader2, AlertCircle, Clock, FileText, Hash, Save } from "lucide-react"
import { cn } from "@/lib/utils"
import { SHORTCUTS } from "@/lib/shortcuts"
import { ShortcutHint } from "@/components/app/shortcut-hint"
import type { Resume } from "@/types/resume"

interface StatusBarProps {
  resume: Resume | null
  saveState: "idle" | "saving" | "saved" | "error"
  lastSavedAt: Date | null
  className?: string
}

function countWords(resume: Resume): number {
  let count = 0
  resume.sections.forEach((s) => {
    if (s.kind === "basic") {
      const f = s.fields
      count += countChars(f.name) + countChars(f.title) + countChars(f.email) +
               countChars(f.phone) + countChars(f.location) + countChars(f.summary) +
               f.links.reduce((a, l) => a + countChars(l.label) + countChars(l.url), 0)
    } else if (s.kind === "custom") {
      s.items.forEach((item) => {
        count += countChars(item.content)
      })
    } else if ("items" in s) {
      s.items.forEach((item: { bullets?: string[]; highlights?: string[]; company?: string; role?: string; school?: string; major?: string; degree?: string; category?: string; items?: string[]; description?: string; name?: string }) => {
        if (item.bullets) count += item.bullets.reduce((a, b) => a + countChars(b), 0)
        if (item.highlights) count += item.highlights.reduce((a, b) => a + countChars(b), 0)
        if (item.items) count += item.items.reduce((a, b) => a + countChars(b), 0)
        count += countChars(item.company) + countChars(item.role) +
                 countChars(item.school) + countChars(item.major) +
                 countChars(item.degree) + countChars(item.category) +
                 countChars(item.description) + countChars(item.name)
      })
    }
  })
  return Math.floor(count / 2) // 中文字符按 2 字计
}

function countChars(s: string | undefined): number {
  return s?.trim().length ?? 0
}

function estimatePages(wordCount: number): number {
  // 经验值: 简历约 500-700 字一页 (A4)
  if (wordCount === 0) return 0
  return Math.max(1, Math.ceil(wordCount / 500))
}

function formatTime(d: Date | null): string {
  if (!d) return "—"
  return d.toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false })
}

export function StatusBar({ resume, saveState, lastSavedAt, className }: StatusBarProps) {
  const stats = useMemo(() => {
    if (!resume) return null
    const words = countWords(resume)
    const pages = estimatePages(words)
    const sections = resume.sections.length
    return { words, pages, sections }
  }, [resume])

  if (!resume || !stats) return null

  return (
    <div
      className={cn(
        "h-7 px-4 flex items-center gap-4 text-[11px] text-muted-foreground border-t border-border/60 bg-secondary/30 backdrop-blur-sm font-mono",
        className,
      )}
    >
      {/* 保存状态 */}
      <div className="inline-flex items-center gap-1.5">
        {saveState === "saving" && (
          <>
            <Loader2 className="size-3 animate-spin text-accent" />
            <span>保存中…</span>
          </>
        )}
        {saveState === "saved" && (
          <>
            <Check className="size-3 text-success" />
            <span className="text-success">已保存</span>
          </>
        )}
        {saveState === "error" && (
          <>
            <AlertCircle className="size-3 text-destructive" />
            <span className="text-destructive">保存失败</span>
          </>
        )}
        {saveState === "idle" && lastSavedAt && (
          <>
            <Save className="size-3" />
            <span>已保存</span>
          </>
        )}
      </div>

      <span className="text-border">|</span>

      {/* 板块数 */}
      <div className="inline-flex items-center gap-1.5">
        <FileText className="size-3" />
        <span className="tabular-nums">{stats.sections} 板块</span>
      </div>

      {/* 字数 */}
      <div className="inline-flex items-center gap-1.5">
        <Hash className="size-3" />
        <span className="tabular-nums">{stats.words} 字</span>
      </div>

      {/* 估算页数 */}
      <div className="inline-flex items-center gap-1.5">
        <span className="tabular-nums">约 {stats.pages} 页</span>
      </div>

      <div className="flex-1" />

      {/* 上次保存时间 */}
      {lastSavedAt && (
        <div className="inline-flex items-center gap-1.5 text-muted-foreground/70">
          <Clock className="size-3" />
          <span className="tabular-nums">{formatTime(lastSavedAt)}</span>
        </div>
      )}

      {/* 快捷键提示 */}
      <div className="hidden sm:inline-flex items-center gap-2 text-muted-foreground/50">
        <ShortcutHint shortcut={SHORTCUTS.UNDO} />
        <ShortcutHint shortcut={SHORTCUTS.SAVE} />
      </div>
      <div className="hidden md:inline-flex items-center gap-2 text-muted-foreground/50">
        <ShortcutHint shortcut={SHORTCUTS.UNDO} />
        <ShortcutHint shortcut={SHORTCUTS.REDO} />
        <ShortcutHint shortcut={SHORTCUTS.SAVE} />
        <ShortcutHint shortcut={SHORTCUTS.SEARCH} />
      </div>
    </div>
  )
}
