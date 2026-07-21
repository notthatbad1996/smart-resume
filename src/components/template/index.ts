import type { ComponentType } from "react"
import type { Resume } from "@/types/resume"
import { TemplateRenderer } from "./TemplateRenderer"

export interface TemplateDef {
  id: string
  name: string
  component: ComponentType<{ resume: Resume; previewTemplateId?: string }>
}

export const TEMPLATES: TemplateDef[] = [
  { id: "classic", name: "经典", component: TemplateRenderer },
  { id: "modern", name: "现代", component: TemplateRenderer },
  { id: "minimal", name: "极简", component: TemplateRenderer },
]

export function getTemplate(id: string): TemplateDef | undefined {
  return TEMPLATES.find((t) => t.id === id)
}