import { useState, useCallback, useEffect, useMemo, memo } from "react"
import { useMediaQuery } from "@/hooks/useMediaQuery"
import { PanelGroup } from "@/components/app/panel-group"
import { useParams, useNavigate } from "react-router-dom"
import { EditorForm } from "@/components/editor/EditorForm"
import { SectionOutline } from "@/components/editor/section-outline"
import { TemplatePreview } from "@/components/template/TemplatePreview"
import { AIAnalysisDialog } from "@/components/editor/AIAnalysisDialog"
import { EditorToolbar } from "@/components/editor/editor-toolbar"
import { LivePreview } from "@/components/editor/live-preview"
import { PreviewSheet } from "@/components/editor/preview-sheet"
import { GenerateDialog } from "@/components/dashboard/GenerateDialog"
import { StatusBar } from "@/components/app/status-bar"
import { useResumeStore, useCurrentResume } from "@/store/resume-store"
import { useSettingsStore } from "@/store/settings-store"
import { useJDMatchStore } from "@/store/jd-match-store"
import { useAutoSave } from "@/hooks/useAutoSave"
import { useEditorShortcuts } from "@/hooks/useEditorShortcuts"
import { useResumeAudit } from "@/hooks/useResumeAudit"
import { useResumePrint } from "@/hooks/useResumePrint"
import { Button } from "@/components/ui/button"
import { EmptyState } from "@/components/app/empty-state"
import {
  FileText,
  Wand2,
  Plus,
  Upload,
} from "lucide-react"
import { customVersion, jdAnalysis } from "@/ai/prompts"
import { ResumeSchema, type Resume } from "@/types/resume"
import { createBlankResume } from "@/data/factories"
import { PRESETS, getDefaultPlacement } from "@/components/template/presets"
import { toast } from "sonner"
import { importResumeFromFile } from "@/lib/import-export"
import { SectionOutlineFAB } from "@/components/editor/section-outline-fab"

type SaveState = "idle" | "saving" | "saved" | "error"

export function EditorPage() {
  const { id: routeId } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const currentId = useResumeStore((s) => s.currentId)
  const setCurrent = useResumeStore((s) => s.setCurrent)
  const addResume = useResumeStore((s) => s.addResume)
  const updateResume = useResumeStore((s) => s.updateResume)
  const editResume = useResumeStore((s) => s.editResume)
  const setTemplateId = useSettingsStore((s) => s.setTemplateId)

  // URL 同步到 store
  useEffect(() => {
    if (routeId && routeId !== currentId) {
      setCurrent(routeId)
    }
  }, [routeId, currentId, setCurrent])

  const currentResume = useCurrentResume()

  const { printRef, handlePrint } = useResumePrint(currentResume?.name)
  const { auditIssueCount, handleRunAudit } = useResumeAudit(currentResume)

  // 弹窗状态
  const [genVersion, setGenVersion] = useState(false)
  const [generateOpen, setGenerateOpen] = useState(false)
  const [previewSheetOpen, setPreviewSheetOpen] = useState(false)
  const [jdDialogOpen, setJDDialogOpen] = useState(false)

  const [activeSectionIndex, setActiveSectionIndex] = useState<number | undefined>()
  const [saveState, setSaveState] = useState<SaveState>("idle")
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null)

  const isLg = useMediaQuery("(min-width: 1024px)")
  const isXl = useMediaQuery("(min-width: 1280px)")

  useEditorShortcuts({
    currentResume,
    updateResume,
    onPreview: () => setPreviewSheetOpen(true),
    onGenerate: () => setGenerateOpen(true),
    onPrint: handlePrint,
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

  // QuickWins 跳到板块
  const jumpToSection = useCallback((sectionIndex: number) => {
    setActiveSectionIndex(sectionIndex)
    requestAnimationFrame(() => {
      setTimeout(() => {
        const el = document.querySelector(`[data-section-index="${sectionIndex}"]`)
        el?.scrollIntoView({ behavior: "smooth", block: "start" })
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

  const handleNew = useCallback(() => {
    addResume(createBlankResume())
  }, [addResume])

  const handleImport = useCallback(async () => {
    const r = await importResumeFromFile()
    if (r) {
      await addResume({ ...r, id: crypto.randomUUID() })
      toast.success("导入成功")
    } else {
      toast.error("文件格式有误, 请检查文件")
    }
  }, [addResume])

  // === 空状态 Guard ===
  if (!currentResume) {
    return (
      <div className="h-full flex items-center justify-center">
        <EditorEmptyGuard
          key="select-resume"
          title="选择一份简历"
          description="从「我的简历」中选择一份简历, 或新建一份开始编辑。"
          onGenerate={() => setGenerateOpen(true)}
          onNew={handleNew}
          onImport={handleImport}
        />
        <GenerateDialog open={generateOpen} onOpenChange={setGenerateOpen} />
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col">
      <EditorToolbar
        currentResume={currentResume}
        templateId={currentResume.meta.templateId}
        onTemplateChange={(id) => {
          const preset = PRESETS[id]
          if (!preset) return
          setTemplateId(id)
          editResume({
            ...currentResume,
            meta: {
              ...currentResume.meta,
              templateId: id,
              skeleton: preset.skeleton,
              layout: {
                ...preset.layout,
                placement: getDefaultPlacement(currentResume.sections, preset.skeleton),
              },
              theme: undefined,
            },
          })
        }}
        auditIssueCount={auditIssueCount}
        onRunAudit={handleRunAudit}
        onPreview={() => setPreviewSheetOpen(true)}
        onExportPDF={handlePrint}
        onJDMatch={() => setJDDialogOpen(true)}
        onGenerateVersion={() => setGenVersion(true)}
        onSettings={() => navigate("/settings")}
      />

      {isXl || isLg ? (
        <PanelGroupMemo
          isXl={isXl}
          jumpToSection={jumpToSection}
          jumpToItem={jumpToItem}
          currentResume={currentResume}
          activeSectionIndex={activeSectionIndex}
        />
      ) : (
        <div className="flex-1 min-h-0 overflow-auto px-4 sm:px-6 py-5">
          <div className="max-w-3xl mx-auto">
            <EditorForm onJumpToSection={jumpToSection} onJumpToItem={jumpToItem} />
          </div>
        </div>
      )}

      <PreviewSheet
        open={previewSheetOpen}
        onOpenChange={setPreviewSheetOpen}
        resume={currentResume}
        onTemplateChange={(id) => {
          const preset = PRESETS[id]
          if (!preset) return
          setTemplateId(id)
          editResume({
            ...currentResume,
            meta: {
              ...currentResume.meta,
              templateId: id,
              skeleton: preset.skeleton,
              layout: {
                ...preset.layout,
                placement: getDefaultPlacement(currentResume.sections, preset.skeleton),
              },
              theme: undefined,
            },
          })
        }}
      />

      {genVersion && (
        <AIAnalysisDialog
          open
          onOpenChange={(open) => { if (!open) setGenVersion(false) }}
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

      {jdDialogOpen && (
        <AIAnalysisDialog
          open
          onOpenChange={(open) => { if (!open) setJDDialogOpen(false) }}
          title="JD 匹配分析"
          needsInput
          inputLabel="目标职位描述"
          inputPlaceholder="粘贴目标 JD, 分析简历匹配度..."
          promptBuilder={(jd) => jdAnalysis(currentResume, jd)}
          onAccept={(resultText, jd) => {
            useJDMatchStore.getState().saveMatch({
              jdText: jd,
              resumeId: currentResume.id,
              resumeName: currentResume.name,
              matchSummary: resultText,
            })
            toast.success("已保存 JD 匹配记录")
          }}
          acceptLabel="保存匹配记录"
        />
      )}

      <SectionOutlineFAB />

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

      <StatusBar
        resume={currentResume}
        saveState={saveState}
        lastSavedAt={lastSavedAt}
      />
    </div>
  )
}

interface EditorEmptyGuardProps {
  title: string
  description: string
  showImport?: boolean
  onGenerate: () => void
  onNew: () => void
  onImport?: () => void
}

const PanelGroupMemo = memo(function PanelGroupMemo({
  isXl,
  jumpToSection,
  jumpToItem,
  currentResume,
  activeSectionIndex,
}: {
  isXl: boolean
  jumpToSection: (i: number) => void
  jumpToItem: (i: number, j: number) => void
  currentResume: Resume
  activeSectionIndex?: number
}) {
  const panels = useMemo(
    () =>
      isXl
        ? [
            { id: "outline", content: <aside className="h-full flex flex-col overflow-hidden border-r border-border/60"><SectionOutline /></aside>, defaultWidth: 0.18, minWidth: 0.12, maxWidth: 0.28 },
            { id: "editor", content: <div className="h-full overflow-auto px-4 sm:px-6 py-5 min-w-0"><div className="max-w-3xl mx-auto"><EditorForm onJumpToSection={jumpToSection} onJumpToItem={jumpToItem} /></div></div>, defaultWidth: 0.45, minWidth: 0.30, maxWidth: 0.65 },
            { id: "preview", content: <aside className="h-full flex flex-col overflow-hidden border-l border-border/60"><LivePreview resume={currentResume} templateId={currentResume.meta.templateId} activeSectionIndex={activeSectionIndex} /></aside>, defaultWidth: 0.37, minWidth: 0.22, maxWidth: 0.50 },
          ]
        : [
            { id: "editor", content: <div className="h-full overflow-auto px-4 sm:px-6 py-5 border-r border-border/60 min-w-0"><div className="max-w-3xl mx-auto"><EditorForm onJumpToSection={jumpToSection} onJumpToItem={jumpToItem} /></div></div>, defaultWidth: 0.55, minWidth: 0.35, maxWidth: 0.65 },
            { id: "preview", content: <aside className="h-full flex flex-col overflow-hidden"><LivePreview resume={currentResume} templateId={currentResume.meta.templateId} activeSectionIndex={activeSectionIndex} /></aside>, defaultWidth: 0.45, minWidth: 0.28, maxWidth: 0.55 },
          ],
    [isXl, jumpToSection, jumpToItem, currentResume, activeSectionIndex],
  )

  return <PanelGroup panels={panels} storageKey={isXl ? "editor-layout-3col" : "editor-layout-2col"} />
})

function EditorEmptyGuard({
  title,
  description,
  showImport,
  onGenerate,
  onNew,
  onImport,
}: EditorEmptyGuardProps) {
  return (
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
  )
}
