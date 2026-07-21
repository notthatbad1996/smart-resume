import type { Resume } from "@/types/resume"
import type { LayoutConfig, ThemeConfig } from "../types"
import { SectionView } from "../shared-views"
import { sectionThemeFromConfig } from "../theme-adapter"

interface Props {
  resume: Resume
  layout: LayoutConfig
  theme: ThemeConfig
}

export function TwoColumnLayout({ resume, layout, theme }: Props) {
  const leftWidth = layout.columns.left?.width ?? 30
  const rightWidth = layout.columns.right?.width ?? 70

  const leftPlacements = layout.placement.filter((p) => p.column === "left").sort((a, b) => a.order - b.order)
  const rightPlacements = layout.placement.filter((p) => p.column === "right").sort((a, b) => a.order - b.order)

  const sectionMap = new Map(resume.sections.map((s) => [s.id, s]))

  const sidebarTheme = {
    ...sectionThemeFromConfig(theme),
    sectionTitle: "text-xs font-bold uppercase tracking-wider mb-2",
    itemCompany: "font-semibold",
    itemRole: "text-xs opacity-70",
    itemBulletList: "list-disc list-inside text-xs space-y-0.5",
  }

  return (
    <div className="flex max-w-[210mm] mx-auto min-h-[297mm]"
      style={{ fontFamily: theme.fontFamily }}>
      <aside className="p-5 space-y-5 shrink-0"
        style={{
          width: `${leftWidth}%`,
          backgroundColor: theme.sidebarBg,
          color: theme.sidebarText,
        }}>
        {leftPlacements.map((p) => {
          const section = sectionMap.get(p.sectionId)
          if (!section) return null
          return <SectionView key={p.sectionId} section={section} theme={sidebarTheme} />
        })}
      </aside>
      <main className="p-6 space-y-6"
        style={{
          width: `${rightWidth}%`,
          backgroundColor: theme.mainBg,
          color: theme.mainText,
        }}>
        {rightPlacements.map((p) => {
          const section = sectionMap.get(p.sectionId)
          if (!section) return null
          return <SectionView key={p.sectionId} section={section} theme={sectionThemeFromConfig(theme)} />
        })}
      </main>
    </div>
  )
}
