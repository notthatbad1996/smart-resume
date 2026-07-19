import { useState, useCallback, useEffect, useMemo, useRef } from "react"
import { useMediaQuery } from "@/hooks/useMediaQuery"
import { PanelGroup } from "@/components/app/panel-group"
import { useParams, useNavigate } from "react-router-dom"
import { useReactToPrint } from "react-to-print"
import { EditorForm } from "@/components/editor/EditorForm"
import { SectionOutline } from "@/components/editor/section-outline"
import { TemplatePreview } from "@/components/template/TemplatePreview"
import { AIAnalysisDialog } from "@/components/editor/AIAnalysisDialog"
import { EditorToolbar } from "@/components/editor/editor-toolbar"
import { LivePreview } from "@/components/editor/live-preview"
import { PreviewSheet } from "@/components/editor/preview-sheet"
import { GenerateDialog } from "@/components/dashboard/GenerateDialog"
import { StatusBar } from "@/components/app/status-bar"
import { useResumeStore } from "@/store/resume-store"
import { useSettingsStore } from "@/store/settings-store"
import { useAIAuditStore } from "@/store/ai-audit-store"
import { useResumeHistoryStore } from "@/store/resume-history-store"
import { useAutoSave } from "@/hooks/useAutoSave"
import { Button } from "@/components/ui/button"

import { calculateHealthScore } from "@/components/app/health-score"
import { EmptyState } from "@/components/app/empty-state"
import {
  FileText,
  Wand2,
  Plus,
  Upload,
} from "lucide-react"
import { customVersion } from "@/ai/prompts"
import { ResumeSchema } from "@/types/resume"
import { toast } from "sonner"
import { importResumeFromFile } from "@/lib/import-export"

import { SectionOutlineFAB } from "@/components/editor/section-outline-fab"

type SaveState = "idle" | "saving" | "saved" | "error"

export function EditorPage() {
  const { id: routeId } = useParams<{ id: string }>()
  const resumes = useResumeStore((s) => s.resumes)
  const currentId = useResumeStore((s) => s.currentId)
  const setCurrent = useResumeStore((s) => s.setCurrent)
  const addResume = useResumeStore((s) => s.addResume)

  // 从 URL 读取 :id 并同步到 store
  useEffect(() => {
    if (routeId && routeId !== currentId) {
      setCurrent(routeId)
    }
  }, [routeId, currentId, setCurrent])
  const updateResume = useResumeStore((s) => s.updateResume)
  const editResume = useResumeStore((s) => s.editResume)
  const setTemplateId = useSettingsStore((s) => s.setTemplateId)

  // 弹窗状态
  const [genVersion, setGenVersion] = useState(false)
  const [generateOpen, setGenerateOpen] = useState(false)
  const [previewSheetOpen, setPreviewSheetOpen] = useState(false)
  const [jdDialogOpen, setJDDialogOpen] = useState(false)
  const [coachSheetOpen, setCoachSheetOpen] = useState(false)

  const [activeSectionIndex, setActiveSectionIndex] = useState<number | undefined>()

  const [saveState, setSaveState] = useState<SaveState>("idle")
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null)

  const isLg = useMediaQuery("(min-width: 1024px)")
  const isXl = useMediaQuery("(min-width: 1280px)")

  const navigate = useNavigate()

  const currentResume = useMemo(
    () => resumes.find((r) => r.id === currentId) ?? null,
    [resumes, currentId],
  )
  const healthScore = useMemo(() => calculateHealthScore(currentResume), [currentResume])

  // AI 体检: 简历变化时自动重跑 (1 秒防抖在 store 内部)
  // 注意: 不能在 effect cleanup 里 resetAudit, 否则每次编辑都会清空 dismissed
  // 正确的做法: 只有卸载时重置 (单独的 effect)
  const runAudit = useAIAuditStore((s) => s.runAudit)
  const resetAudit = useAIAuditStore((s) => s.reset)
  const auditIssueCount = useAIAuditStore((s) => s.issues.length)
  useEffect(() => {
    if (currentResume) {
      // 静默体检：不重置 dismissed、不更新 lastAuditedAt，避免覆盖按钮体检的时间戳
      runAudit(currentResume, { silent: true })
    }
    // 不要在这里 reset - dismissed 需要跨编辑保留
  }, [currentResume, runAudit])

  // 只在组件卸载时重置 (避免下次进入残留 stale 状态)
  useEffect(() => {
    return () => {
      resetAudit()
    }
  }, [resetAudit])

  const handleRunAudit = useCallback(() => {
    if (!currentResume) return
    runAudit(currentResume, { force: true })
    // 少量问题给于鼓励, 多问题给具体预期
    setTimeout(() => {
      const count = useAIAuditStore.getState().issues.length
      const impact = useAIAuditStore.getState().totalImpact()
      if (count === 0) {
        toast.success("体检完成", {
          description: "你的简历没有明显问题, 继续保持 ✨",
          duration: 2500,
        })
      } else {
        toast("体检完成", {
          description: `发现 ${count} 条优化建议, 预计可加 ${impact} 分`,
          duration: 3500,
        })
      }
    }, 100)
  }, [currentResume, runAudit])

  // QuickWins 跳到板块 (滚动到对应 [data-section-index] 锚点)
  const jumpToSection = useCallback((sectionIndex: number) => {
    setActiveSectionIndex(sectionIndex)
    requestAnimationFrame(() => {
      setTimeout(() => {
        const el = document.querySelector(`[data-section-index="${sectionIndex}"]`)
        el?.scrollIntoView({ behavior: "smooth", block: "start" })
        // 给一点高亮反馈 (成熟产品细节)
        el?.classList.add("ring-2", "ring-accent/40", "ring-offset-2", "ring-offset-background")
        setTimeout(() => {
          el?.classList.remove("ring-2", "ring-accent/40", "ring-offset-2", "ring-offset-background")
        }, 1200)
      }, 80)
    })
  }, [])

  const jumpToItem = useCallback((sectionIndex: number, itemIndex: number) => {
    setActiveSectionIndex(sectionIndex)
    requestAnimationFrame(() => {
      const el = document.querySelector(
        `[data-section-index="${sectionIndex}"] [data-item-index="${itemIndex}"]`,
      )
      el?.scrollIntoView({ behavior: "smooth", block: "center" })
    })
  }, [])

  // 打印 ref: 全屏预览面板里有独立 print ref, 编辑器顶部"导出 PDF"也用
  // 这里保留一个隐藏的打印源以兼容 toolbar 按钮 (任何布局都能调用)
  const printRef = useRef<HTMLDivElement>(null)
  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: currentResume?.name ?? "简历",
    pageStyle:
      "@page { margin: 0; size: A4; } html, body { margin: 0; padding: 0; } * { box-sizing: border-box; print-color-adjust: exact; -webkit-print-color-adjust: exact; }",
  })

  useAutoSave(
    useCallback(() => {
      if (!currentResume) return
      setSaveState("saving")
      updateResume(currentResume)
        .then(() => {
          setSaveState("saved")
          setLastSavedAt(new Date())
          setTimeout(() => setSaveState("idle"), 2000)
        })
        .catch(() => setSaveState("error"))
    }, [currentResume, updateResume]),
  )

  // 键盘快捷键
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey
      if (!mod) return
      if (e.key === "s") {
        e.preventDefault()
        if (currentResume) {
          updateResume(currentResume).then(() => {
            setSaveState("saved")
            setLastSavedAt(new Date())
            toast.success("已保存", { duration: 1500 })
            setTimeout(() => setSaveState("idle"), 2000)
          })
        }
      } else if (e.key === "n") {
        e.preventDefault()
        setGenerateOpen(true)
      } else if (e.key === "p") {
        e.preventDefault()
        handlePrint()
      } else if ((e.key === "z" || e.key === "Z") && e.shiftKey) {
        e.preventDefault()
        const history = useResumeHistoryStore.getState()
        const next = history.redo()
        if (next && currentResume) {
          history.pushUndo(currentResume)
          updateResume(next)
          toast.success("已重做", { duration: 1500 })
        }
      } else if (e.key === "z" || e.key === "Z") {
        e.preventDefault()
        const history = useResumeHistoryStore.getState()
        const prev = history.undo()
        if (prev && currentResume) {
          history.pushRedo(currentResume)
          updateResume(prev)
          toast.success("已撤销", { duration: 1500 })
        }
      } else if (e.key === ".") {
        e.preventDefault()
        setCoachSheetOpen((v) => !v)
      } else if (e.key === "/") {
        e.preventDefault()
        setPreviewSheetOpen((v) => !v)
      }
      // 注意: Cmd/Ctrl+K 由 AppLayout 的 CommandPalette 全局处理
    }
    window.addEventListener("keydown", handler)
    return () => window.removeEventListener("keydown", handler)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentResume, updateResume, handlePrint])

  const handleAIRewrite = (
    sectionIndex: number,
    itemIndex: number,
    bulletIndex: number,
    rewritten: string,
  ) => {
    if (!currentResume) return
    const section = currentResume.sections[sectionIndex]
    if (section.kind !== "experience" && section.kind !== "project") return
    const items = [...section.items] as Array<{ bullets: string[] }>
    const item = items[itemIndex]
    items[itemIndex] = {
      ...item,
      bullets: item.bullets.map((b: string, i: number) =>
        i === bulletIndex ? rewritten : b,
      ),
    }
    const newSections = [...currentResume.sections] as typeof currentResume.sections
    newSections[sectionIndex] = { ...section, items } as typeof section
    editResume({
      ...currentResume,
      sections: newSections,
      meta: { ...currentResume.meta, updatedAt: new Date().toISOString() },
    })
  }

  const handleNew = () => {
    const id = crypto.randomUUID()
    const now = new Date().toISOString()
    addResume({
      id,
      name: "新简历",
      sections: [
        {
          kind: "basic",
          title: "基本信息",
          fields: {
            name: "",
            title: "",
            email: "",
            phone: "",
            location: "",
            links: [],
            summary: "",
          },
        },
        { kind: "experience", title: "工作经历", items: [] },
        { kind: "education", title: "教育背景", items: [] },
        { kind: "skill", title: "技能", items: [] },
      ],
      meta: { templateId: "classic", createdAt: now, updatedAt: now },
    })
  }

  const handleImport = async () => {
    const r = await importResumeFromFile()
    if (r) {
      await addResume({ ...r, id: crypto.randomUUID() })
      toast.success("导入成功")
    } else {
      toast.error("文件格式有误, 请检查文件")
    }
  }

  // === 空状态 Guard ===
  // 路由层已将 /editor → 重定向到首页，此处只捕获简历被删后 currentId 失效的场景
  const emptyGuard = useMemo(() => {
    if (resumes.length === 0 || !currentResume) {
      return (
        <EditorEmptyGuard
          key="select-resume"
          title="选择一份简历"
          description="从「我的简历」中选择一份简历, 或新建一份开始编辑。"
          onGenerate={() => setGenerateOpen(true)}
          onNew={handleNew}
          onImport={handleImport}
        />
      )
    }
    return null
  }, [resumes.length, currentResume, handleNew, handleImport])

  if (emptyGuard) {
    return (
      <div className="h-full flex items-center justify-center">
        {emptyGuard}
        <GenerateDialog open={generateOpen} onOpenChange={setGenerateOpen} />
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col">
      {/* === Toolbar (上下文操作条) === */}
      <EditorToolbar
        currentResume={currentResume}
        templateId={currentResume?.meta.templateId ?? "classic"}
        onTemplateChange={(id) => {
          setTemplateId(id)
          if (currentResume) {
            editResume({
              ...currentResume,
              meta: { ...currentResume.meta, templateId: id },
            })
          }
        }}
        auditIssueCount={auditIssueCount}
        onRunAudit={handleRunAudit}
        onPreview={() => setPreviewSheetOpen(true)}
        onExportPDF={handlePrint}
        onJDMatch={() => setJDDialogOpen(true)}
        onGenerateVersion={() => setGenVersion(true)}
        onCoach={() => setCoachSheetOpen(true)}
        onSettings={() => navigate("/settings")}
      />

       {/* === 主区: 三栏可拖拽布局 (自制拖拽分隔条) ===
            xl+: [大纲 | 编辑区 | 预览] — 可拖拽分隔条调整宽度
            lg:  [编辑区 | 预览] — 可拖拽
            <lg: [编辑区] (大纲/预览走 Sheet/Drawer)
       */}
      {isXl || isLg ? (
        <PanelGroup
          panels={isXl ? [
            { id: "outline", content: <aside className="h-full flex flex-col overflow-hidden border-r border-border/60"><SectionOutline /></aside>, defaultWidth: 0.18, minWidth: 0.12, maxWidth: 0.28 },
            { id: "editor", content: <div className="h-full overflow-auto px-4 sm:px-6 py-5 min-w-0"><div className="max-w-3xl mx-auto"><EditorForm onAIRewrite={handleAIRewrite} onJumpToSection={jumpToSection} onJumpToItem={jumpToItem} /></div></div>, defaultWidth: 0.45, minWidth: 0.30, maxWidth: 0.65 },
            { id: "preview", content: <aside className="h-full flex flex-col overflow-hidden border-l border-border/60"><LivePreview resume={currentResume} templateId={currentResume?.meta.templateId ?? "classic"} activeSectionIndex={activeSectionIndex} /></aside>, defaultWidth: 0.37, minWidth: 0.22, maxWidth: 0.50 },
          ] : [
            { id: "editor", content: <div className="h-full overflow-auto px-4 sm:px-6 py-5 border-r border-border/60 min-w-0"><div className="max-w-3xl mx-auto"><EditorForm onAIRewrite={handleAIRewrite} onJumpToSection={jumpToSection} onJumpToItem={jumpToItem} /></div></div>, defaultWidth: 0.55, minWidth: 0.35, maxWidth: 0.65 },
            { id: "preview", content: <aside className="h-full flex flex-col overflow-hidden"><LivePreview resume={currentResume} templateId={currentResume?.meta.templateId ?? "classic"} activeSectionIndex={activeSectionIndex} /></aside>, defaultWidth: 0.45, minWidth: 0.28, maxWidth: 0.55 },
          ]}
          storageKey={isXl ? "editor-layout-3col" : "editor-layout-2col"}
        />
      ) : (
        <div className="flex-1 min-h-0 overflow-auto px-4 sm:px-6 py-5">
          <div className="max-w-3xl mx-auto">
            <EditorForm
              onAIRewrite={handleAIRewrite}
              onJumpToSection={jumpToSection}
              onJumpToItem={jumpToItem}
            />
          </div>
        </div>
      )}

      {/* === 移动端 / 小屏浮动按钮: 召唤全屏预览 (AI 通过 toolbar 按钮) === */}
      {/* 避免与全局 FloatingAIButton 重叠, 保持单层 z-index 体系 */}

      {/* === 全屏预览 Sheet === */}
      <PreviewSheet
        open={previewSheetOpen}
        onOpenChange={setPreviewSheetOpen}
        resume={currentResume}
        onTemplateChange={(id) => {
          setTemplateId(id)
          editResume({
            ...currentResume,
            meta: { ...currentResume.meta, templateId: id },
          })
        }}
      />

      {/* === 一键多版本 (产物型) === */}
      {genVersion && (
        <AIAnalysisDialog
          open
          onOpenChange={(open) => {
            if (!open) setGenVersion(false)
          }}
          title="一键多版本"
          needsInput
          inputLabel="目标职位描述"
          inputPlaceholder="粘贴目标 JD, 生成定制版简历..."
          promptBuilder={(jd) => customVersion(currentResume, jd)}
          onAccept={(resultText) => {
            const trimmed = resultText.trim().replace(/^```json\s*|\s*```$/g, "")
            try {
              const parsed = JSON.parse(trimmed)
              const safe = ResumeSchema.safeParse(parsed)
              if (!safe.success) {
                toast.error("AI 输出无法解析为简历, 请重试或复制结果手动保存")
                return
              }
              const newResume = {
                ...safe.data,
                id: crypto.randomUUID(),
                name: `${currentResume.name} · 定制版`,
                meta: {
                  templateId: currentResume.meta.templateId,
                  createdAt: new Date().toISOString(),
                  updatedAt: new Date().toISOString(),
                },
              }
              addResume(newResume)
              toast.success("已生成定制版简历并保存")
            } catch {
              toast.error("AI 输出格式有误, 请重试或手动复制结果")
            }
          }}
          acceptLabel="保存为新简历"
        />
      )}

      <GenerateDialog open={generateOpen} onOpenChange={setGenerateOpen} />

      {/* 小屏大纲浮动按钮（< xl 时显示） */}
      <SectionOutlineFAB />

      {/* 隐藏的打印源: 供 toolbar "导出 PDF" 使用, 任何布局都能调用 */}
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
          resume={currentResume}
          templateId={currentResume.meta.templateId}
          onTemplateChange={() => {}}
          showSelector={false}
          showPrint={false}
        />
      </div>

      {/* 底部状态栏 */}
      <StatusBar
        resume={currentResume}
        saveState={saveState}
        lastSavedAt={lastSavedAt}
      />
    </div>
  )
}



// ─── 空状态 Guard ─────────────────────────────────────

interface EditorEmptyGuardProps {
  title: string
  description: string
  showImport?: boolean
  onGenerate: () => void
  onNew: () => void
  onImport?: () => void
}

function EditorEmptyGuard({
  title,
  description,
  showImport,
  onGenerate,
  onNew,
  onImport,
}: EditorEmptyGuardProps) {
  return (
    <>
      <EmptyState
        variant="hero"
        icon={FileText}
        title={title}
        description={description}
        action={
          <div className="flex gap-2 flex-wrap justify-center">
            <Button variant="gold" onClick={onGenerate}>
              <Wand2 className="size-4" />
              生成示例简历
            </Button>
            <Button variant="outline" onClick={onNew}>
              <Plus className="size-4" />
              从空白开始
            </Button>
            {showImport && onImport && (
              <Button variant="ghost" onClick={onImport}>
                <Upload className="size-4" />
                导入 JSON
              </Button>
            )}
          </div>
        }
      />
    </>
  )
}
