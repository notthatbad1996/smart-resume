import type { ThemeConfig } from "./types"
import type { TemplateTheme } from "./shared-views"

export function sectionThemeFromConfig(theme: ThemeConfig): TemplateTheme {
  return {
    sectionTitle: "text-base font-bold border-l-4 pl-2 mb-3",
    itemCompany: "font-semibold",
    itemRole: "text-xs",
    itemDate: "text-xs mb-1",
    itemBulletList: "list-disc list-inside text-xs space-y-0.5",
    itemBulletItem: "",
    itemDescription: "text-xs mt-1 leading-relaxed",
    itemLink: "text-[10px] mt-1 font-mono break-all",
    skillCategory: "font-semibold",
    skillItems: "",
    customContent: "text-xs whitespace-pre-wrap leading-relaxed mb-3 last:mb-0",
    bulletStyle: "disc",
  }
}
