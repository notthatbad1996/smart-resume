import type { ThemeConfig } from "./types"
import type { TemplateTheme } from "./shared-views"

export function sectionThemeFromConfig(theme: ThemeConfig, area: "sidebar" | "main" = "main"): TemplateTheme {
  const body = area === "sidebar" ? theme.fontSize.sidebarBody : theme.fontSize.mainBody
  const itemTitle = area === "sidebar" ? theme.fontSize.sidebarItemTitle : theme.fontSize.mainItemTitle
  const sectionTitle = area === "sidebar" ? theme.fontSize.sidebarTitle : theme.fontSize.mainTitle
  return {
    sectionTitle: `font-bold border-l-4 pl-2 mb-3 text-[${sectionTitle}px]`,
    itemCompany: `font-semibold text-[${itemTitle}px]`,
    itemRole: `text-[${body - 1}px]`,
    itemDate: `text-[${body - 1}px] mb-1`,
    itemBulletList: `list-disc list-inside text-[${body}px] space-y-0.5`,
    itemBulletItem: "",
    itemDescription: `text-[${body}px] mt-1 leading-relaxed`,
    itemLink: `text-[${body - 2}px] mt-1 font-mono break-all`,
    skillCategory: `font-semibold text-[${itemTitle}px]`,
    skillItems: `text-[${body}px]`,
    customContent: `text-[${body}px] whitespace-pre-wrap leading-relaxed mb-3 last:mb-0`,
    bulletStyle: "disc",
  }
}
