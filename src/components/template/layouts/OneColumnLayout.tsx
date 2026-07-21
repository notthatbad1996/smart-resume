import type { Resume } from "@/types/resume"
import type { LayoutConfig, ThemeConfig } from "../types"
import { SectionView } from "../shared-views"
import { sectionThemeFromConfig } from "../theme-adapter"

interface Props {
  resume: Resume
  layout: LayoutConfig
  theme: ThemeConfig
}

export function OneColumnLayout({ resume, layout, theme }: Props) {
  const ordered = [...layout.placement]
    .filter((p) => p.column === "right")
    .sort((a, b) => a.order - b.order)

  const sectionMap = new Map(resume.sections.map((s) => [s.id, s]))

  return (
    <div className="max-w-[210mm] mx-auto bg-white p-8 font-sans min-h-[297mm]"
      style={{ fontFamily: theme.fontFamily, backgroundColor: theme.mainBg, color: theme.mainText }}>
      {ordered.map((p) => {
        const section = sectionMap.get(p.sectionId)
        if (!section) return null
        return <SectionView key={p.sectionId} section={section} theme={sectionThemeFromConfig(theme)} />
      })}
    </div>
  )
}
