import type { TemplatePreset, ThemeConfig, LayoutConfig, SectionPlacement, Skeleton } from "./types"

export const MODERN_LAYOUT: LayoutConfig = {
  columns: { left: { width: 30 }, right: { width: 70 } },
  placement: [],
}

export const MODERN_THEME: ThemeConfig = {
  sidebarBg: "#0f172a",
  sidebarText: "#e2e8f0",
  sidebarAccent: "#818cf8",
  mainBg: "#ffffff",
  mainText: "#1e293b",
  accentColor: "#6366f1",
  fontFamily: "ui-sans-serif, system-ui",
  fontSize: { sidebarTitle: 11, sidebarItemTitle: 11, sidebarBody: 11, mainTitle: 14, mainItemTitle: 13, mainBody: 12 },
  spacing: { sectionGap: 24, itemGap: 12 },
}

export const CLASSIC_LAYOUT: LayoutConfig = {
  columns: {},
  placement: [],
}

export const CLASSIC_THEME: ThemeConfig = {
  sidebarBg: "#ffffff",
  sidebarText: "#374151",
  sidebarAccent: "#1f2937",
  mainBg: "#ffffff",
  mainText: "#111827",
  accentColor: "#374151",
  fontFamily: "ui-serif, Georgia",
  fontSize: { sidebarTitle: 13, sidebarItemTitle: 13, sidebarBody: 12, mainTitle: 13, mainItemTitle: 13, mainBody: 12 },
  spacing: { sectionGap: 20, itemGap: 10 },
}

export const MINIMAL_THEME: ThemeConfig = {
  sidebarBg: "#ffffff",
  sidebarText: "#6b7280",
  sidebarAccent: "#111827",
  mainBg: "#ffffff",
  mainText: "#111827",
  accentColor: "#111827",
  fontFamily: "ui-sans-serif, system-ui",
  fontSize: { sidebarTitle: 13, sidebarItemTitle: 13, sidebarBody: 12, mainTitle: 13, mainItemTitle: 13, mainBody: 12 },
  spacing: { sectionGap: 16, itemGap: 8 },
}

export const PRESETS: Record<string, TemplatePreset> = {
  classic: {
    id: "classic", name: "经典",
    skeleton: "1col", layout: CLASSIC_LAYOUT, theme: CLASSIC_THEME,
  },
  modern: {
    id: "modern", name: "现代",
    skeleton: "2col", layout: MODERN_LAYOUT, theme: MODERN_THEME,
  },
  minimal: {
    id: "minimal", name: "极简",
    skeleton: "1col", layout: CLASSIC_LAYOUT, theme: MINIMAL_THEME,
  },
}

export function getDefaultPlacement(
  sections: { id: string; kind: string }[],
  skeleton: Skeleton,
): SectionPlacement[] {
  if (skeleton === "1col") {
    return sections.map((s, i) => ({ sectionId: s.id, column: "right", order: i }))
  }
  let leftOrder = 0
  let rightOrder = 0
  return sections.map((s) => {
    if (s.kind === "basic" || s.kind === "skill") {
      return { sectionId: s.id, column: "left", order: leftOrder++ }
    }
    return { sectionId: s.id, column: "right", order: rightOrder++ }
  })
}
