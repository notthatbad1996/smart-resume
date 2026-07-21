import type { ResumeMeta } from "@/types/resume"
import type { LayoutConfig, ThemeConfig, Skeleton } from "./types"
import { PRESETS } from "./presets"

export function resolveLayout(meta: ResumeMeta): LayoutConfig {
  return meta.layout ?? PRESETS[meta.templateId]?.layout ?? PRESETS.classic.layout
}

export function resolveTheme(meta: ResumeMeta): ThemeConfig {
  return meta.theme ?? PRESETS[meta.templateId]?.theme ?? PRESETS.classic.theme
}

export function resolveSkeleton(meta: ResumeMeta): Skeleton {
  return meta.skeleton ?? PRESETS[meta.templateId]?.skeleton ?? "1col"
}
