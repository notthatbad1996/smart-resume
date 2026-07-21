import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { AIToolbarMenu } from "@/components/editor/ai-toolbar-menu"
import { LayoutPanel } from "@/components/editor/LayoutPanel"
import { ThemePanel } from "@/components/editor/ThemePanel"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { useResumeHistoryStore } from "@/store/resume-history-store"
import { useResumeStore } from "@/store/resume-store"
import { RotateCcw, Eye, Download, PencilLine, Layout, Palette } from "lucide-react"
import { SHORTCUTS, shortcutText } from "@/lib/shortcuts"
import type { Resume } from "@/types/resume"

const TEMPLATE_NAMES: Record<string, string> = {
  classic: "经典模板",
  modern: "现代模板",
  minimal: "简约模板",
}

interface EditorToolbarProps {
  currentResume: Resume
  templateId: string
  onTemplateChange: (id: string) => void
  auditIssueCount: number
  onRunAudit: () => void
  onPreview: () => void
  onExportPDF: () => void
  onJDMatch?: () => void
  onGenerateVersion?: () => void
  onCoach?: () => void
  onSettings?: () => void
}

export function EditorToolbar({
  currentResume,
  templateId,
  onTemplateChange,
  auditIssueCount,
  onRunAudit,
  onPreview,
  onExportPDF,
  onJDMatch,
  onGenerateVersion,
  onCoach,
  onSettings,
}: EditorToolbarProps) {
  const canUndo = useResumeHistoryStore((s) => s.undoStack.length > 0)
  const canRedo = useResumeHistoryStore((s) => s.redoStack.length > 0)
  const undo = useResumeHistoryStore((s) => s.undo)
  const redo = useResumeHistoryStore((s) => s.redo)
  const pushRedo = useResumeHistoryStore((s) => s.pushRedo)
  const pushUndo = useResumeHistoryStore((s) => s.pushUndo)
  const updateResume = useResumeStore((s) => s.updateResume)
  const editResume = useResumeStore((s) => s.editResume)

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    editResume({
      ...currentResume,
      name: e.target.value,
      meta: { ...currentResume.meta, updatedAt: new Date().toISOString() },
    })
  }

  const handleUndo = () => {
    const prev = undo()
    if (prev && currentResume) {
      pushRedo(currentResume)
      updateResume(prev)
    }
  }

  const handleRedo = () => {
    const next = redo()
    if (next && currentResume) {
      pushUndo(currentResume)
      updateResume(next)
    }
  }

  return (
    <div className="h-10 px-4 border-b border-border/60 bg-background/85 backdrop-blur-md flex items-center gap-1 sticky top-0 z-20">
      {/* 简历名称 */}
      <div className="group/name relative flex items-center shrink-0">
        <Input
          value={currentResume.name}
          onChange={handleNameChange}
          aria-label="简历名称"
          className="text-sm font-semibold w-[120px] min-w-0 sm:w-auto sm:max-w-[200px] border-transparent hover:border-border focus-visible:border-ring px-2 pr-6 h-7"
        />
        <PencilLine className="absolute right-2 size-3 text-transparent group-hover/name:text-muted-foreground/50 pointer-events-none transition-colors" />
      </div>

      <div className="mx-1.5 h-5 w-px bg-border/50 shrink-0" />

      {/* 撤销/重做 */}
      <Tooltip>
        <TooltipTrigger render={<Button variant="ghost" size="icon-sm" className="h-7 w-7" onClick={handleUndo} disabled={!canUndo}>
          <RotateCcw className="size-3.5" />
        </Button>} />
        <TooltipContent>撤销 ({shortcutText(SHORTCUTS.UNDO)})</TooltipContent>
      </Tooltip>
      <Tooltip>
        <TooltipTrigger render={<Button variant="ghost" size="icon-sm" className="h-7 w-7" onClick={handleRedo} disabled={!canRedo}>
          <RotateCcw className="size-3.5 [transform:rotateY(180deg)]" />
        </Button>} />
        <TooltipContent>重做 ({shortcutText(SHORTCUTS.REDO)})</TooltipContent>
      </Tooltip>

      <div className="mx-1.5 h-5 w-px bg-border/50 shrink-0" />

      {/* 模板选择 */}
      <Select value={templateId} onValueChange={(v) => onTemplateChange(v as string)}>
        <SelectTrigger className="h-7 text-xs w-[110px] lg:w-[130px]">
          <SelectValue>{TEMPLATE_NAMES[templateId]}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="classic">经典模板</SelectItem>
          <SelectItem value="modern">现代模板</SelectItem>
          <SelectItem value="minimal">简约模板</SelectItem>
        </SelectContent>
      </Select>

      <Popover>
        <PopoverTrigger render={<Button variant="ghost" size="sm" className="text-xs"><Layout className="size-3.5" />布局</Button>} />
        <PopoverContent align="end" className="w-72">
          <LayoutPanel resume={currentResume} />
        </PopoverContent>
      </Popover>

      <Popover>
        <PopoverTrigger render={<Button variant="ghost" size="sm" className="text-xs"><Palette className="size-3.5" />主题</Button>} />
        <PopoverContent align="end" className="w-72">
          <ThemePanel resume={currentResume} />
        </PopoverContent>
      </Popover>

      <div className="mx-1.5 h-5 w-px bg-border/50 shrink-0" />

      {/* AI 工具箱 */}
      <AIToolbarMenu
        onAudit={onRunAudit}
        onJDMatch={onJDMatch ?? (() => {})}
        onGenerateVersion={onGenerateVersion ?? (() => {})}
        onCoach={onCoach ?? (() => {})}
        onSettings={onSettings ?? (() => {})}
        issueCount={auditIssueCount}
      />

      <div className="flex-1" />

      {/* 预览 */}
      <Tooltip>
        <TooltipTrigger render={<Button variant="ghost" size="sm" className="h-7 px-2" onClick={onPreview}>
          <Eye className="size-3.5" />
          <span className="hidden xl:inline ml-1">全屏预览</span>
        </Button>} />
        <TooltipContent>全屏预览 ({shortcutText(SHORTCUTS.PREVIEW)})</TooltipContent>
      </Tooltip>

      {/* 导出 PDF */}
      <Button variant="gold" size="sm" className="h-7" onClick={onExportPDF}>
        <Download className="size-3.5" />
        <span className="hidden sm:inline ml-1">导出 PDF</span>
      </Button>
    </div>
  )
}
