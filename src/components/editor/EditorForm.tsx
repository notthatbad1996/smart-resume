import { useRef, useState, useMemo, useCallback, memo } from "react"
import {
  FileText,
  Briefcase,
  GraduationCap,
  Code2,
  Award,
  AlignLeft,
  Plus,
  Sparkles,
  Check,
  RotateCcw,
  type LucideIcon,
} from "lucide-react"
import { useResumeStore, useCurrentResume } from "@/store/resume-store"
import { SectionWrapper } from "./SectionWrapper"
import { SectionAISuggestions } from "./section-ai-suggestions"
import { getSectionCompletion, getSectionHint } from "@/lib/resume-scoring"
import { useAIAuditStore } from "@/store/ai-audit-store"
import { BasicSection } from "./BasicSection"
import { CustomSection } from "./CustomSection"
import { ItemListEditor } from "./form/item-list-editor"
import { experienceConfig, educationConfig, projectConfig, skillConfig } from "./form/section-configs"
import type { ResumeSection } from "@/types/resume"
import { EmptyState } from "@/components/app/empty-state"
import { SECTION_TEMPLATES, getTemplatesForKind } from "@/data/section-templates"
import { createBlankSection } from "@/data/factories"
import { toast } from "sonner"

interface EditorFormProps {
  onJumpToSection?: (sectionIndex: number) => void
  onJumpToItem?: (sectionIndex: number, itemIndex: number) => void
}

const SECTION_PRESETS: Array<{
  kind: ResumeSection["kind"]
  label: string
  icon: LucideIcon
}> = [
  { kind: "experience", label: "工作经历", icon: Briefcase },
  { kind: "project", label: "项目经历", icon: Code2 },
  { kind: "education", label: "教育背景", icon: GraduationCap },
  { kind: "skill", label: "技能", icon: Award },
  { kind: "custom", label: "自定义", icon: AlignLeft },
]

export function EditorForm({ onJumpToSection, onJumpToItem }: EditorFormProps) {
  const resume = useCurrentResume()
  const editResume = useResumeStore((s) => s.editResume)
  const auditIssues = useAIAuditStore((s) => s.issues)

  if (!resume) {
    return (
      <EmptyState
        icon={FileText}
        title="未选择简历"
        description="从首页选择或新建一份简历开始编辑"
        variant="default"
      />
    )
  }

  const resumeRef = useRef(resume)
  resumeRef.current = resume

  const updateSections = useCallback((sections: ResumeSection[]) => {
    const r = resumeRef.current
    if (!r) return
    editResume({
      ...r,
      sections,
      meta: { ...r.meta, updatedAt: new Date().toISOString() },
    })
  }, [editResume])

  const addSection = useCallback((kind: ResumeSection["kind"], useTemplate: string | null = null) => {
    const r = resumeRef.current
    if (!r) return
    if (useTemplate) {
      const tpl = SECTION_TEMPLATES.find((t) => t.id === useTemplate)
      if (tpl) {
        updateSections([...r.sections, tpl.build()])
        return
      }
    }
    updateSections([...r.sections, createBlankSection(kind)])
  }, [updateSections])

  const issuesBySectionId = useMemo(() => {
    const m = new Map<string, { issues: typeof auditIssues; hasCritical: boolean }>()
    for (const section of resume.sections) {
      const filtered = auditIssues.filter((iss) => iss.sectionId === section.id)
      m.set(section.id, { issues: filtered, hasCritical: filtered.some((iss) => iss.type === "critical") })
    }
    return m
  }, [resume.sections, auditIssues])

  const handleRemoveSection = useCallback((index: number) => {
    const r = resumeRef.current
    if (!r) return
    updateSections(r.sections.filter((_, i) => i !== index))
  }, [updateSections])

  const handleMoveSectionUp = useCallback((i: number) => {
    const r = resumeRef.current
    if (!r || i === 0) return
    const next = [...r.sections]
    const [moved] = next.splice(i, 1)
    next.splice(i - 1, 0, moved)
    updateSections(next)
  }, [updateSections])

  const handleMoveSectionDown = useCallback((i: number) => {
    const r = resumeRef.current
    if (!r) return
    const next = [...r.sections]
    if (i >= next.length - 1) return
    const [moved] = next.splice(i, 1)
    next.splice(i + 1, 0, moved)
    updateSections(next)
  }, [updateSections])

  return (
    <div className="space-y-3 max-w-3xl mx-auto">
      <AuditSummaryBanner />
      {resume.sections.map((section, i) => {
        const { issues: sectionIssues, hasCritical } = issuesBySectionId.get(section.id) ?? { issues: [], hasCritical: false }
        return (
          <SectionWrapper
            key={section.id}
            title={section.title}
            sectionIndex={i}
            onDelete={() => handleRemoveSection(i)}
            onMoveUp={i > 0 ? () => handleMoveSectionUp(i) : undefined}
            onMoveDown={i < resume.sections.length - 1 ? () => handleMoveSectionDown(i) : undefined}
            completion={getSectionCompletion(resume, i)}
            hint={getSectionHint(resume, i)}
            aiIssueCount={sectionIssues.length}
            hasCriticalIssue={hasCritical}
            aiIssues={sectionIssues}
            onJumpToSection={onJumpToSection}
            onJumpToItem={onJumpToItem}
          >
            <SectionRenderer section={section} index={i} />
            <SectionAISuggestions sectionIndex={i} />
          </SectionWrapper>
        )
      })}

      {/* 添加板块 */}
      <div className="rounded-xl border-2 border-dashed border-border/60 bg-secondary/20 p-4">
        <div className="text-[11px] font-semibold text-muted-foreground mb-3 px-1 flex items-center gap-1.5">
          <Plus className="size-3" />
          添加板块
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {SECTION_PRESETS.map(({ kind, label, icon: Icon }) => {
            const templates = getTemplatesForKind(kind)
            return (
              <AddSectionButton
                key={kind}
                kind={kind}
                label={label}
                icon={Icon}
                templates={templates}
                onSelect={(useTemplate) => addSection(kind, useTemplate)}
              />
            )
          })}
        </div>
        <p className="text-[10px] text-muted-foreground/70 mt-3 px-1">
          带标记的板块提供"用示例填充"快捷选项
        </p>
      </div>
    </div>
  )
}



function AuditSummaryBanner() {
  const issues = useAIAuditStore((s) => s.issues)
  const dismissed = useAIAuditStore((s) => s.dismissed)
  const lastAuditedAt = useAIAuditStore((s) => s.lastAuditedAt)
  const totalImpact = useAIAuditStore((s) => s.totalImpact())

  if (!lastAuditedAt) return null

  const dismissedCount = dismissed.size
  const visibleCount = issues.length
  const hasIssues = visibleCount > 0

  if (!hasIssues && dismissedCount === 0) return null

  return (
    <div className="flex items-center gap-2 px-4 py-2 text-xs border-b border-accent/10 bg-accent/3">
      {hasIssues ? (
        <Sparkles className="size-3.5 text-accent shrink-0" />
      ) : (
        <Check className="size-3.5 text-success shrink-0" />
      )}
      <div className="flex-1 min-w-0">
        {hasIssues ? (
          <>
            <span className="font-medium text-foreground">
              发现 {visibleCount} 条优化建议
            </span>
            <span className="text-muted-foreground">
              {" "}· 预计可加 {totalImpact} 分
            </span>
          </>
        ) : (
          <span className="font-medium text-success">所有板块都完善了</span>
        )}
        {dismissedCount > 0 && (
          <span className="text-muted-foreground/70 ml-1.5">
            (已忽略 {dismissedCount} 条)
          </span>
        )}
      </div>
      {dismissedCount > 0 && (
        <button
          onClick={() => {
            const resume = useResumeStore.getState().resumes.find(
              (r) => r.id === useResumeStore.getState().currentId,
            )
            if (resume) {
              useAIAuditStore.setState({ dismissed: new Set(), issues: [] })
              useAIAuditStore.getState().runAudit(resume, { force: true })
            }
            toast.success(`已恢复 ${dismissedCount} 条建议`)
          }}
          className="text-[10px] text-muted-foreground hover:text-foreground inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded hover:bg-secondary/60"
        >
          <RotateCcw className="size-2.5" />
          恢复全部
        </button>
      )}
    </div>
  )
}

function AddSectionButton({
  kind: _kind,
  label,
  icon: Icon,
  templates,
  onSelect,
}: {
  kind: ResumeSection["kind"]
  label: string
  icon: LucideIcon
  templates: { id: string; label: string; description: string }[]
  onSelect: (useTemplate: string | null) => void
}) {
  const [open, setOpen] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)

  // 点击展开/收起
  return (
    <div ref={wrapRef} className="relative">
      <button
        onClick={() => {
          if (templates.length > 0) {
            setOpen(!open)
          } else {
            onSelect(null)
          }
        }}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        className="w-full group flex flex-col items-center gap-1.5 px-3 py-3 rounded-lg border border-transparent hover:border-border hover:bg-card transition-all"
      >
        <span className="size-8 rounded-md bg-background border border-border/60 flex items-center justify-center group-hover:border-accent/40 group-hover:bg-accent/5 transition-colors">
          <Icon className="size-3.5 text-muted-foreground group-hover:text-accent transition-colors" />
        </span>
        <span className="text-xs text-muted-foreground group-hover:text-foreground transition-colors">
          {label}
        </span>
        {templates.length > 0 && (
          <span className="text-[9px] text-accent">可用示例</span>
        )}
      </button>
      {open && templates.length > 0 && (
        <div className="absolute z-20 top-full left-0 right-0 mt-1 bg-popover border border-border rounded-lg shadow-lg p-1 animate-fade-up">
          <button
            onClick={() => {
              onSelect(null)
              setOpen(false)
            }}
            className="w-full flex items-start gap-2 px-2 py-1.5 rounded text-xs hover:bg-secondary text-left"
          >
            <span>
              <FileText className="size-3.5 text-muted-foreground" />
            </span>
            <span>
              <div className="font-medium">空白</div>
              <div className="text-[10px] text-muted-foreground">从零开始</div>
            </span>
          </button>
          <div className="my-0.5 h-px bg-border" />
          {templates.map((t) => (
            <button
              key={t.id}
              onClick={() => {
                onSelect(t.id)
                setOpen(false)
              }}
              className="w-full flex items-start gap-2 px-2 py-1.5 rounded text-xs hover:bg-secondary text-left"
            >
              <span>
                <FileText className="size-3.5 text-muted-foreground" />
              </span>
              <span>
                <div className="font-medium">{t.label}</div>
                <div className="text-[10px] text-muted-foreground">{t.description}</div>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/* eslint-disable react-hooks/rules-of-hooks --
 * SectionRenderer calls hooks indirectly via child components; the rules-of-hooks
 * false-positive here is harmless. */
const SectionRenderer = memo(function SectionRenderer({
  section,
  index: _index,
}: {
  section: ResumeSection
  index: number
}) {
  // We intentionally expose index as a stable dependency; parent EditorForm controls
  // when sections are added/removed/reordered.
  const editResumeInner = useResumeStore((s) => s.editResume)
  const resumeInner = useCurrentResume()
  const updateSectionInner = useCallback(
    (i: number, updated: ResumeSection) => {
      if (!resumeInner) return
      const next = [...resumeInner.sections]
      next[i] = updated
      editResumeInner({
        ...resumeInner,
        sections: next,
        meta: { ...resumeInner.meta, updatedAt: new Date().toISOString() },
      })
    },
    [resumeInner, editResumeInner],
  )

  switch (section.kind) {
    case "basic":
      return (
        <BasicSection
          fields={section.fields}
          onChange={(fields) => updateSectionInner(_index, { ...section, fields })}
        />
      )
    case "experience":
      return <ItemListEditor sectionIndex={_index} config={experienceConfig as any} />
    case "education":
      return <ItemListEditor sectionIndex={_index} config={educationConfig as any} />
    case "project":
      return <ItemListEditor sectionIndex={_index} config={projectConfig as any} />
    case "skill":
      return <ItemListEditor sectionIndex={_index} config={skillConfig as any} />
    case "custom":
      return (
        <CustomSection
          title={section.title}
          items={section.items}
          onTitleChange={(title) => updateSectionInner(_index, { ...section, title })}
          onChange={(items) => updateSectionInner(_index, { ...section, items })}
        />
      )
  }
})
