export interface ShortcutDef {
  keys: readonly string[]
  label: string
}

export const SHORTCUTS = {
  SAVE: { keys: ["⌘", "S"], label: "保存" },
  SEARCH: { keys: ["⌘", "K"], label: "搜索" },
  UNDO: { keys: ["⌘", "Z"], label: "撤销" },
  REDO: { keys: ["⇧", "⌘", "Z"], label: "重做" },
  NEW: { keys: ["⌘", "N"], label: "新建空白简历" },
  EXPORT_PDF: { keys: ["⌘", "P"], label: "导出 PDF" },
  AI_COACH: { keys: ["⌘", "."], label: "AI 教练" },
  PREVIEW: { keys: ["⌘", "/"], label: "全屏预览" },
} as const satisfies Record<string, ShortcutDef>

export function shortcutText(shortcut: ShortcutDef): string {
  return shortcut.keys.join("")
}
