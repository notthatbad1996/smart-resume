import { useRef, useState } from "react"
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
import { useResumeStore } from "@/store/resume-store"
import { SectionWrapper } from "./SectionWrapper"
import { SectionAISuggestions } from "./section-ai-suggestions"
import { getSectionCompletion, getSectionHint } from "@/lib/resume-scoring"
import { useAIAuditStore } from "@/store/ai-audit-store"
import { BasicSection } from "./BasicSection"
import { EducationSection } from "./EducationSection"
import { ExperienceSection } from "./ExperienceSection"
import { ProjectSection } from "./ProjectSection"
import { SkillSection } from "./SkillSection"
import { CustomSection } from "./CustomSection"
import type { ResumeSection } from "@/types/resume"
import { EmptyState } from "@/components/app/empty-state"
import { SECTION_TEMPLATES, getTemplatesForKind } from "@/data/section-templates"
import { cn } from "@/lib/utils"

interface EditorFormProps {
  onAIRewrite?: (
    sectionIndex: number,
    itemIndex: number,
    bulletIndex: number,
    rewritten: string,
  ) => void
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

export function EditorForm({ onAIRewrite, onJumpToSection, onJumpToItem }: EditorFormProps) {
  const resume = useResumeStore((s) => {
    if (!s.currentId) return null
    return s.resumes.find((r) => r.id === s.currentId) ?? null
  })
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

  const updateSections = (sections: ResumeSection[]) => {
    editResume({
      ...resume,
      sections,
      meta: { ...resume.meta, updatedAt: new Date().toISOString() },
    })
  }

  const updateSection = (index: number, section: ResumeSection) => {
    const next = [...resume.sections]
    next[index] = section
    updateSections(next)
  }

  const addSection = (kind: ResumeSection["kind"], useTemplate: string | null = null) => {
    const blank: Record<string, ResumeSection> = {
      basic: {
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
      education: { kind: "education", title: "教育背景", items: [] },
      experience: { kind: "experience", title: "工作经历", items: [] },
      project: { kind: "project", title: "项目经历", items: [] },
      skill: { kind: "skill", title: "技能", items: [] },
      custom: { kind: "custom", title: "自定义模块", items: [] },
    }
    if (useTemplate) {
      const tpl = SECTION_TEMPLATES.find((t) => t.id === useTemplate)
      if (tpl) {
        updateSections([...resume.sections, tpl.build()])
        return
      }
    }
    updateSections([...resume.sections, blank[kind]])
  }

  const removeSection = (index: number) => {
    updateSections(resume.sections.filter((_, i) => i !== index))
  }

  const moveSection = (from: number, to: number) => {
    if (from === to) return
    const next = [...resume.sections]
    const [moved] = next.splice(from, 1)
    next.splice(to, 0, moved)
    updateSections(next)
  }

  const renderSection = (section: ResumeSection, index: number) => {
    switch (section.kind) {
      case "basic":
        return (
          <BasicSection
            fields={section.fields}
            onChange={(fields) => updateSection(index, { ...section, fields })}
          />
        )
      case "education":
        return (
          <EducationSection
            items={section.items}
            onChange={(items) => updateSection(index, { ...section, items })}
            sectionIndex={index}
          />
        )
      case "experience":
        return (
          <ExperienceSection
            items={section.items}
            onChange={(items) => updateSection(index, { ...section, items })}
            onAIRewrite={
              onAIRewrite
                ? (itemIndex, bulletIndex, text) =>
                    onAIRewrite(index, itemIndex, bulletIndex, text)
                : undefined
            }
            sectionIndex={index}
          />
        )
      case "project":
        return (
          <ProjectSection
            items={section.items}
            onChange={(items) => updateSection(index, { ...section, items })}
            onAIRewrite={
              onAIRewrite
                ? (itemIndex, bulletIndex, text) =>
                    onAIRewrite(index, itemIndex, bulletIndex, text)
                : undefined
            }
            sectionIndex={index}
          />
        )
      case "skill":
        return (
          <SkillSection
            items={section.items}
            onChange={(items) => updateSection(index, { ...section, items })}
            sectionIndex={index}
          />
        )
      case "custom":
        return (
          <CustomSection
            title={section.title}
            items={section.items}
            onTitleChange={(title) => updateSection(index, { ...section, title })}
            onChange={(items) => updateSection(index, { ...section, items })}
          />
        )
    }
  }

  return (
    <div className="space-y-3 max-w-3xl mx-auto">
      <AuditSummaryBanner />
      {resume.sections.map((section, i) => {
        const sectionIssues = auditIssues.filter((iss) => iss.sectionIndex === i)
        const hasCritical = sectionIssues.some((iss) => iss.type === "critical")
        return (
          <SectionWrapper
            key={`${section.kind}-${i}`}
            title={section.title}
            sectionIndex={i}
            onDelete={() => removeSection(i)}
            onMoveUp={i > 0 ? () => moveSection(i, i - 1) : undefined}
            onMoveDown={
              i < resume.sections.length - 1 ? () => moveSection(i, i + 1) : undefined
            }
            completion={getSectionCompletion(resume, i)}
            hint={getSectionHint(resume, i)}
            aiIssueCount={sectionIssues.length}
            hasCriticalIssue={hasCritical}
            aiIssues={sectionIssues}
            onJumpToSection={onJumpToSection}
            onJumpToItem={onJumpToItem}
          >
            {renderSection(section, i)}
            {/* 只显示 section 级别的建议 (没有 itemIndex 的) */}
            <SectionAISuggestions sectionIndex={i} />
          </SectionWrapper>
        )
      })}

      {/* 添加板块 */}
      <div className="rounded-xl border-2 border-dashed border-border/60 bg-secondary/20 p-4">
        <div className="text-[11px] font-semibold uppercase tracking-[0.15em] text-muted-foreground mb-3 px-1 flex items-center gap-1.5">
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
          <Sparkles className="inline size-2.5 mr-0.5" />
          带 ✨ 标记的板块提供"用示例填充"快捷选项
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

  // 完全没问题 + 没被忽略的 → 不显示 (避免冗余)
  if (!hasIssues && dismissedCount === 0) return null

  return (
    <div
      className={cn(
        "rounded-xl border px-3.5 py-2.5 flex items-center gap-3",
        hasIssues
          ? "border-accent/30 bg-gradient-to-r from-accent/8 to-transparent"
          : "border-success/30 bg-success/5",
      )}
    >
      <span
        className={cn(
          "size-7 rounded-lg flex items-center justify-center shrink-0",
          hasIssues ? "bg-accent/15 text-accent" : "bg-success/15 text-success",
        )}
      >
        {hasIssues ? <Sparkles className="size-3.5" /> : <Check className="size-3.5" />}
      </span>
      <div className="flex-1 min-w-0 text-xs">
        {hasIssues ? (
          <>
            <span className="font-semibold text-foreground">
              发现 {visibleCount} 条优化建议
            </span>
            <span className="text-muted-foreground">
              {" "}· 预计可加 {totalImpact} 分
            </span>
          </>
        ) : (
          <span className="font-semibold text-success">所有板块都完善了 ✨</span>
        )}
        {dismissedCount > 0 && (
          <span className="text-muted-foreground/80 ml-1.5">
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
              // 重置 dismissed 并强制重跑, 重新计算 issues
              useAIAuditStore.setState({ dismissed: new Set(), issues: [] })
              useAIAuditStore.getState().runAudit(resume, { force: true })
            }
            toast.success(`已恢复 ${dismissedCount} 条建议`)
          }}
          className="text-[10px] text-muted-foreground hover:text-foreground inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded hover:bg-secondary/60"
          title="恢复所有被忽略的建议"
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
  templates: { id: string; label: string; description: string; emoji: string }[]
  onSelect: (useTemplate: string | null) => void
}) {
  const [open, setOpen] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)

  // 简单的 hover 展开
  return (
    <div
      ref={wrapRef}
      className="relative"
      onMouseLeave={() => setOpen(false)}
    >
      <button
        onClick={() => {
          if (templates.length > 0) {
            setOpen(!open)
          } else {
            onSelect(null)
          }
        }}
        className="w-full group flex flex-col items-center gap-1.5 px-3 py-3 rounded-lg border border-transparent hover:border-border hover:bg-card transition-all"
      >
        <span className="size-8 rounded-md bg-background border border-border/60 flex items-center justify-center group-hover:border-accent/40 group-hover:bg-accent/5 transition-colors">
          <Icon className="size-3.5 text-muted-foreground group-hover:text-accent transition-colors" />
        </span>
        <span className="text-xs text-muted-foreground group-hover:text-foreground transition-colors">
          {label}
        </span>
        {templates.length > 0 && (
          <span className="text-[9px] text-accent">✨ 可用示例</span>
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
            <span>📄</span>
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
              <span>{t.emoji}</span>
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
