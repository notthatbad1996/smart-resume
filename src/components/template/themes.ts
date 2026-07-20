import type { TemplateTheme } from "./shared-views"

export const classicTheme: TemplateTheme = {
  sectionTitle: "text-sm font-bold uppercase tracking-wider border-b border-gray-200 mb-2 pb-1 text-gray-800",
  itemCompany: "font-semibold text-gray-900",
  itemRole: "text-xs text-gray-500",
  itemDate: "text-xs text-gray-500",
  itemBulletList: "list-disc list-inside text-xs mt-1 space-y-0.5 text-gray-700",
  itemBulletItem: "",
  itemDescription: "text-xs text-gray-700 mt-1",
  itemLink: "text-[10px] text-gray-500 mt-1 font-mono break-all",
  skillCategory: "font-semibold text-gray-900",
  skillItems: "text-gray-700",
  customContent: "text-xs text-gray-700 whitespace-pre-wrap leading-relaxed mb-3 last:mb-0",
  bulletStyle: "disc",
}

export const modernTheme: TemplateTheme = {
  sectionTitle: "text-base font-bold text-slate-800 border-l-4 border-indigo-500 pl-2 mb-3",
  itemCompany: "font-semibold text-slate-800",
  itemRole: "text-xs text-slate-500",
  itemDate: "text-xs text-slate-400 mb-1",
  itemBulletList: "list-disc list-inside text-xs space-y-0.5 text-slate-700",
  itemBulletItem: "",
  itemDescription: "text-xs text-slate-600 mt-1 leading-relaxed",
  itemLink: "text-[10px] text-indigo-400 mt-1 font-mono break-all",
  skillCategory: "font-semibold text-gray-900",
  skillItems: "text-gray-600",
  customContent: "text-xs text-slate-600 whitespace-pre-wrap leading-relaxed mb-3 last:mb-0",
  bulletStyle: "disc",
}

export const minimalTheme: TemplateTheme = {
  sectionTitle: "text-sm font-bold mb-3 pb-1.5 text-gray-800 tracking-tight border-b border-gray-200",
  itemCompany: "font-semibold text-gray-900",
  itemRole: "text-xs text-gray-500 mb-1",
  itemDate: "text-xs text-gray-400",
  itemBulletList: "",
  itemBulletItem: "",
  itemDescription: "text-xs text-gray-700 mt-1 leading-relaxed",
  itemLink: "text-[10px] text-gray-500 mt-1 font-mono break-all",
  skillCategory: "font-semibold text-gray-800",
  skillItems: "text-gray-600",
  customContent: "text-xs text-gray-700 whitespace-pre-wrap leading-relaxed mb-3 last:mb-0",
  bulletStyle: "none",
  bulletPrefix: "•",
}
