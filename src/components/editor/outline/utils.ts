import type { ResumeSection, Resume } from "@/types/resume"
import { FileText, Briefcase, Code2, GraduationCap, Award, Building2, School, Wrench } from "lucide-react"
import type { LucideIcon } from "lucide-react"

export const SECTION_KIND_ICON: Record<string, LucideIcon> = {
  basic: FileText,
  experience: Briefcase,
  project: Code2,
  education: GraduationCap,
  skill: Award,
  custom: FileText,
}

export const ITEM_ICON: Record<string, LucideIcon> = {
  experience: Building2,
  project: Code2,
  education: School,
  skill: Wrench,
}

export const SECTION_DND = "outline-section"
export const ITEM_DND_PREFIX = "outline-item-"

export function getItemLabel(sectionKind: string, item: Record<string, unknown>): { label: string; sublabel?: string } {
  if (sectionKind === "experience") {
    const company = (item.company as string) || ""
    const role = (item.role as string) || ""
    return { label: company || role || "未命名经历", sublabel: company && role ? role : undefined }
  }
  if (sectionKind === "education") {
    const school = (item.school as string) || ""
    const major = (item.major as string) || ""
    return { label: school || "未命名学校", sublabel: major || undefined }
  }
  if (sectionKind === "project") return { label: (item.name as string) || "未命名项目" }
  if (sectionKind === "skill") {
    const cat = (item.category as string) || ""
    const skillCount = ((item.items as string[]) || []).filter(Boolean).length
    return { label: cat || "未命名分类", sublabel: skillCount > 0 ? `${skillCount} 项` : undefined }
  }
  return { label: "" }
}

export function hasItems(section: unknown): boolean {
  const sec = section as { kind: string; items?: unknown[]; fields?: Record<string, unknown> }
  if (sec.kind === "basic") return !!sec.fields
  return ["experience", "project", "education", "skill"].includes(sec.kind) && !!sec.items && sec.items.length > 0
}

export function createBlankItem(kind: string): Record<string, unknown> {
  const id = crypto.randomUUID()
  switch (kind) {
    case "experience": return { id, company: "", role: "", startDate: "", endDate: "", bullets: [] }
    case "education": return { id, school: "", major: "", degree: "", startDate: "", endDate: "", highlights: [] }
    case "project": return { id, name: "", role: "", description: "", bullets: [], link: "" }
    case "skill": return { id, category: "", items: [] }
    default: return { id, content: "" }
  }
}

export function scrollTo(el: Element | null) {
  if (!(el instanceof HTMLElement)) return
  el.scrollIntoView({ behavior: "instant", block: "start" })
  el.classList.add("ring-2", "ring-accent/50", "ring-offset-2", "ring-offset-background", "transition-all", "duration-300")
  setTimeout(() => {
    el.classList.remove("ring-2", "ring-accent/50", "ring-offset-2", "ring-offset-background")
  }, 1400)
}

export function getItemMeta(sectionKind: string, item: Record<string, unknown>): string | undefined {
  if (sectionKind === "experience") {
    const s = item.startDate as string
    const e = item.endDate as string
    return s ? `${s} - ${e || "至今"}` : undefined
  }
  if (sectionKind === "education") {
    const s = item.startDate as string
    const e = item.endDate as string
    return s ? `${s} - ${e || "至今"}` : undefined
  }
  if (sectionKind === "project") {
    const c = (item.bullets as string[])?.filter(Boolean).length ?? 0
    return c > 0 ? `${c} 项要点` : undefined
  }
  if (sectionKind === "skill") {
    const c = (item.items as string[])?.filter(Boolean).length ?? 0
    return c > 0 ? `${c} 项` : undefined
  }
  return undefined
}
