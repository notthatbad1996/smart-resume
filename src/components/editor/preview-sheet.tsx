import { useRef } from "react"
import { useReactToPrint } from "react-to-print"
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { TemplatePreview } from "@/components/template/TemplatePreview"
import { TemplateGallery } from "@/components/template/template-gallery"
import { Download, LayoutTemplate, FileText, Maximize2 } from "lucide-react"
import { toast } from "sonner"
import type { Resume } from "@/types/resume"
import { useSettingsStore } from "@/store/settings-store"
import { useResumeStore } from "@/store/resume-store"
import { TEMPLATES } from "@/components/template"
import { cn } from "@/lib/utils"

interface PreviewSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  resume: Resume
  onTemplateChange: (id: string) => void
}

/**
 * 全屏预览: 模板画廊 + 完整预览 + 导出 PDF。
 *
 * 替代原来"预览导出" tab 的内容, 但以全屏 Dialog 形式按需召唤,
 * 让编辑主视图不再被 tab 打断。
 */
export function PreviewSheet({
  open,
  onOpenChange,
  resume,
  onTemplateChange,
}: PreviewSheetProps) {
  const setTemplateId = useSettingsStore((s) => s.setTemplateId)
  const editResume = useResumeStore((s) => s.editResume)

  const printRef = useRef<HTMLDivElement>(null)
  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: resume.name,
    pageStyle:
      "@page { margin: 0; size: A4; } html, body { margin: 0; padding: 0; } * { box-sizing: border-box; print-color-adjust: exact; -webkit-print-color-adjust: exact; }",
  })

  const handleSelect = (id: string) => {
    setTemplateId(id)
    editResume({
      ...resume,
      meta: { ...resume.meta, templateId: id },
    })
    onTemplateChange(id)
    toast.success(`已切换到 ${TEMPLATES.find((t) => t.id === id)?.name ?? id}`)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="w-[62vw] max-w-[1100px] sm:max-w-[1100px] max-h-[94vh] p-0 overflow-hidden gap-0"
        showCloseButton={false}
      >
        <DialogTitle className="sr-only">简历预览与模板</DialogTitle>

        {/* === 顶部条 === */}
        <div className="flex items-center gap-3 px-5 py-3 border-b border-border/60 bg-gradient-to-b from-cream/40 to-background">
          <div className="size-8 rounded-lg bg-accent/10 flex items-center justify-center shrink-0">
            <Maximize2 className="size-4 text-accent" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-[11px] uppercase tracking-[0.18em] text-accent font-semibold">
              Preview
            </div>
            <h2 className="font-display text-lg text-foreground tracking-tight leading-tight">
              简历预览与模板
            </h2>
          </div>

          <div className="hidden sm:flex items-center gap-1 text-[10px] text-muted-foreground/80">
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-secondary/50">
              <FileText className="size-2.5" />
              {resume.name}
            </span>
          </div>

          <Button variant="gold" size="sm" onClick={() => handlePrint()}>
            <Download className="size-3.5" />
            导出 PDF
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onOpenChange(false)}
            className="text-muted-foreground"
          >
            关闭
          </Button>
        </div>

        {/* === 内容: 上画廊 + 下预览 === */}
        <div className="overflow-y-auto max-h-[calc(94vh-58px)] bg-cream/30">
          {/* --- 模板画廊 --- */}
          <div className="px-6 py-5 border-b border-border/40">
            <SectionHeader
              icon={LayoutTemplate}
              kicker="Template Gallery"
              title="选择模板"
              desc="点击预览, 实时切换。 不同模板适合不同场景。"
            />
            <TemplateGallery
              resume={resume}
              selectedId={resume.meta.templateId}
              onSelect={handleSelect}
            />
          </div>

          {/* --- 完整预览 --- */}
          <div className="px-6 py-5">
            <SectionHeader
              icon={FileText}
              kicker="Full Preview"
              title="最终效果"
              desc="所见即所得, 这就是投递时的样子。"
            />
            <div className="rounded-xl border border-border/60 overflow-hidden paper-shadow bg-card">
              <TemplatePreview
                resume={resume}
                templateId={resume.meta.templateId}
                onTemplateChange={handleSelect}
                showSelector={false}
                showPrint={false}
              />
            </div>
            <p className="text-center text-[10px] text-muted-foreground/60 mt-3 font-mono">
              A4 · 1 页 · 约 600 字 / 页
            </p>
          </div>
        </div>

        {/* === 隐藏的打印源 === */}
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
            templateId={resume.meta.templateId}
            onTemplateChange={() => {}}
            showSelector={false}
            showPrint={false}
          />
        </div>
      </DialogContent>
    </Dialog>
  )
}

function SectionHeader({
  icon: Icon,
  kicker,
  title,
  desc,
}: {
  icon: typeof LayoutTemplate
  kicker: string
  title: string
  desc: string
}) {
  return (
    <div className="mb-3.5">
      <div className="text-[10px] uppercase tracking-[0.18em] text-accent font-semibold mb-1 flex items-center gap-1.5">
        <Icon className="size-2.5" />
        {kicker}
      </div>
      <h3 className="font-display text-lg text-foreground tracking-tight">{title}</h3>
      <p className={cn("text-xs text-muted-foreground mt-0.5")}>{desc}</p>
    </div>
  )
}
