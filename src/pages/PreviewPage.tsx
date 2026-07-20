import { useRef, useState, useEffect } from "react"
import { useReactToPrint } from "react-to-print"
import { useResumeStore } from "@/store/resume-store"
import { TemplatePreview } from "@/components/template/TemplatePreview"
import { useSettingsStore } from "@/store/settings-store"
import {
  FileText,
  ArrowRight,
  LayoutTemplate,
  Download,
  Maximize2,
  Minimize2,
} from "lucide-react"
import { Link } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { EmptyState } from "@/components/app/empty-state"
import { TEMPLATES } from "@/components/template"
import { cn } from "@/lib/utils"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

export function PreviewPage() {
  const resumes = useResumeStore((s) => s.resumes)
  const templateId = useSettingsStore((s) => s.templateId)
  const setTemplateId = useSettingsStore((s) => s.setTemplateId)
  const currentId = useResumeStore((s) => s.currentId)
  const setCurrent = useResumeStore((s) => s.setCurrent)
  const editResume = useResumeStore((s) => s.editResume)
  const [selectedResumeId, setSelectedResumeId] = useState<string | null>(currentId)
  const resume = resumes.find((r) => r.id === (selectedResumeId ?? currentId)) ?? resumes[0]

  // 沉浸模式：隐藏顶部栏，全屏无干扰预览
  const [immersive, setImmersive] = useState(false)
  // 沉浸模式下的控制条自动隐藏
  const [showFloatingBar, setShowFloatingBar] = useState(true)
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // 切换模板时同步写入当前简历的 meta, 确保 Dashboard / Editor 一致可见
  const applyTemplate = (id: string) => {
    setTemplateId(id)
    if (resume) {
      editResume({
        ...resume,
        meta: { ...resume.meta, templateId: id, updatedAt: new Date().toISOString() },
      })
    }
  }

  // 沉浸模式下，鼠标移动显示控制条，3s 后自动隐藏
  useEffect(() => {
    if (!immersive) return
    const handleMouseMove = () => {
      setShowFloatingBar(true)
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current)
      hideTimerRef.current = setTimeout(() => setShowFloatingBar(false), 3000)
    }
    window.addEventListener("mousemove", handleMouseMove)
    return () => {
      window.removeEventListener("mousemove", handleMouseMove)
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current)
    }
  }, [immersive])

  // 沉浸模式下键盘快捷键
  useEffect(() => {
    if (!immersive) return
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setImmersive(false)
      }
      // 1/2/3 快速切换模板
      const idx = Number.parseInt(e.key) - 1
      if (idx >= 0 && idx < TEMPLATES.length && resume) {
        applyTemplate(TEMPLATES[idx].id)
      }
    }
    window.addEventListener("keydown", handler)
    return () => window.removeEventListener("keydown", handler)
  }, [immersive, resume]) // eslint-disable-line react-hooks/exhaustive-deps

  // 打印 ref
  const printRef = useRef<HTMLDivElement>(null)
  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: resume?.name ?? "简历",
    pageStyle:
      "@page { margin: 0; size: A4; } html, body { margin: 0; padding: 0; } * { box-sizing: border-box; print-color-adjust: exact; -webkit-print-color-adjust: exact; }",
  })

  if (!resume) {
    return (
      <div className="h-full flex items-center justify-center">
        <EmptyState
          variant="hero"
          icon={FileText}
          title="还没有简历可预览"
          description="前往首页创建你的第一份简历"
          action={
            <Link to="/">
              <Button variant="gold">
                前往首页
                <ArrowRight className="size-4" />
              </Button>
            </Link>
          }
        />
      </div>
    )
  }

  return (
    <div className={cn("h-full flex flex-col", immersive && "bg-black/5")}>
      {/* 顶部栏（非沉浸模式） */}
      {!immersive && (
        <div className="px-4 sm:px-6 py-2.5 border-b border-border/60 bg-background/80 backdrop-blur-md flex items-center gap-2 sm:gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <LayoutTemplate className="size-4 text-muted-foreground" />
            <h2 className="text-sm font-semibold">模板预览</h2>
          </div>

          {/* 简历选择 */}
          {resumes.length > 1 && (
            <Select
              value={resume.id}
              onValueChange={(v) => {
                setSelectedResumeId(v as string)
                setCurrent(v as string)
              }}
            >
              <SelectTrigger className="h-8 w-44 text-xs" aria-label="选择简历">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {resumes.map((r) => (
                  <SelectItem key={r.id} value={r.id}>
                    {r.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          <div className="flex-1" />

          {/* 模板选择器 */}
          <div className="flex gap-1.5 bg-secondary/50 p-1 rounded-lg">
            {TEMPLATES.map((t) => {
              const active = t.id === (resume.meta.templateId ?? templateId)
              return (
                <button
                  key={t.id}
                  onClick={() => applyTemplate(t.id)}
                  className={cn(
                    "px-3 py-1.5 rounded-md text-xs font-medium transition-all",
                    active
                      ? "bg-card text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {t.name}
                </button>
              )
            })}
          </div>

          <Button variant="ghost" size="sm" onClick={() => setImmersive(true)} title="沉浸预览">
            <Maximize2 className="size-3.5" />
          </Button>

          <Button variant="gold" size="sm" onClick={() => handlePrint()}>
            <Download className="size-3.5" />
            导出 PDF
          </Button>
        </div>
      )}

      {/* 沉浸模式浮动控制条 */}
      {immersive && (
        <div
          className={cn(
            "fixed top-0 left-0 right-0 z-30 transition-all duration-300",
            showFloatingBar ? "translate-y-0 opacity-100" : "-translate-y-full opacity-0",
          )}
        >
          <div className="mx-auto max-w-4xl px-4 py-2 flex items-center gap-2">
            <div className="flex-1" />
            <div className="flex gap-1.5 bg-background/90 backdrop-blur-md border border-border/60 rounded-xl p-1 shadow-lg">
              {TEMPLATES.map((t) => {
                const active = t.id === (resume.meta.templateId ?? templateId)
                return (
                  <button
                    key={t.id}
                    onClick={() => applyTemplate(t.id)}
                    className={cn(
                      "px-2.5 py-1 rounded-lg text-xs font-medium transition-all",
                      active
                        ? "bg-card text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                    title={`切换到 ${t.name}`}
                  >
                    {t.name}
                  </button>
                )
              })}
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handlePrint()}
              className="bg-background/90 backdrop-blur-md border border-border/60 shadow-lg"
              title="导出 PDF"
            >
              <Download className="size-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setImmersive(false)}
              className="bg-background/90 backdrop-blur-md border border-border/60 shadow-lg"
              title="退出沉浸模式 (Esc)"
            >
              <Minimize2 className="size-3.5" />
            </Button>
          </div>
        </div>
      )}

      {/* 预览内容 */}
      <div
        className={cn(
          "flex-1 overflow-auto",
          immersive ? "bg-white dark:bg-gray-950" : "bg-cream/40",
        )}
        onMouseEnter={() => immersive && setShowFloatingBar(true)}
      >
        <div className={cn("mx-auto px-6 py-8", immersive ? "max-w-[210mm]" : "max-w-4xl")}>
          <TemplatePreview
            resume={resume}
            templateId={resume.meta.templateId ?? templateId}
            onTemplateChange={setTemplateId}
            showSelector={false}
            showPrint={false}
          />
        </div>
        {/* 沉浸模式底部提示 */}
        {immersive && (
          <div className="text-center text-[10px] text-muted-foreground/40 pb-4">
            移动鼠标显示控制栏 · 按 1/2/3 切换模板 · Esc 退出沉浸模式
          </div>
        )}
      </div>

      {/* 隐藏打印源 */}
      <div
        aria-hidden
        style={{
          position: "fixed",
          top: 0,
          left: "-99999px",
          width: "210mm",
          pointerEvents: "none",
        }}
      >
        <TemplatePreview
          ref={printRef}
          resume={resume}
          templateId={resume.meta.templateId ?? templateId}
          onTemplateChange={() => {}}
          showSelector={false}
          showPrint={false}
        />
      </div>
    </div>
  )
}
