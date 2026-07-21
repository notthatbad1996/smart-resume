import type { Resume, ResumeSection } from "@/types/resume"
import type { LayoutConfig, ThemeConfig } from "../types"
import { SectionView, BasicView } from "../shared-views"
import { sectionThemeFromConfig } from "../theme-adapter"

function renderSection(
  section: ResumeSection,
  sectionTheme: ReturnType<typeof sectionThemeFromConfig>,
  bodySize: number,
) {
  if (section.kind === "basic") {
    return <BasicView section={section} bodySize={bodySize} />
  }
  return <SectionView section={section} theme={sectionTheme} />
}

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
    ...sectionThemeFromConfig(theme, "sidebar"),
    sectionTitle: `font-bold uppercase tracking-wider mb-2 text-[${theme.fontSize.sidebarTitle}px]`,
    itemRole: `opacity-70 text-[${theme.fontSize.sidebarBody - 1}px]`,
    itemBulletList: `list-disc list-inside space-y-0.5 text-[${theme.fontSize.sidebarBody}px]`,
    itemDate: `text-[${theme.fontSize.sidebarBody - 1}px] mb-1`,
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
          return <div key={p.sectionId}>{renderSection(section, sidebarTheme, theme.fontSize.sidebarBody)}</div>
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
          return <div key={p.sectionId}>{renderSection(section, sectionThemeFromConfig(theme, "main"), theme.fontSize.mainBody)}</div>
        })}
      </main>
    </div>
  )
}
