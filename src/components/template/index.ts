import type { ComponentType } from "react"
import type { Resume } from "@/types/resume"
import { ClassicTemplate } from "./ClassicTemplate"
import { ModernTemplate } from "./ModernTemplate"
import { MinimalTemplate } from "./MinimalTemplate"

export interface TemplateDef {
  id: string
  name: string
  component: ComponentType<{ resume: Resume }>
}

export const TEMPLATES: TemplateDef[] = [
  { id: "classic", name: "经典", component: ClassicTemplate },
  { id: "modern", name: "现代", component: ModernTemplate },
  { id: "minimal", name: "极简", component: MinimalTemplate },
]

export function getTemplate(id: string): TemplateDef | undefined {
  return TEMPLATES.find((t) => t.id === id)
}