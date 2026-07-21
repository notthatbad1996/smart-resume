import type { Resume } from "@/types/resume"
import type { ThemeConfig } from "@/components/template/types"
import { useResumeStore } from "@/store/resume-store"
import { resolveTheme } from "@/components/template/resolver"
import { PRESETS } from "@/components/template/presets"

interface Props {
  resume: Resume
}

const COLOR_FIELDS: { key: keyof ThemeConfig; label: string }[] = [
  { key: "sidebarBg", label: "侧边栏背景" },
  { key: "sidebarText", label: "侧边栏文字" },
  { key: "sidebarAccent", label: "侧边栏强调" },
  { key: "mainBg", label: "主区背景" },
  { key: "mainText", label: "主区文字" },
  { key: "accentColor", label: "强调色" },
]

export function ThemePanel({ resume }: Props) {
  const editResume = useResumeStore((s) => s.editResume)
  const theme = resolveTheme(resume.meta)
  const preset = PRESETS[resume.meta.templateId]

  const updateTheme = (patch: Partial<ThemeConfig>) => {
    editResume({
      ...resume,
      meta: {
        ...resume.meta,
        theme: { ...theme, ...patch },
        updatedAt: new Date().toISOString(),
      },
    })
  }

  const resetToPreset = () => {
    editResume({
      ...resume,
      meta: {
        ...resume.meta,
        theme: undefined,
        updatedAt: new Date().toISOString(),
      },
    })
  }

  return (
    <div className="space-y-4 p-4">
      <div className="flex items-center justify-between">
        <label className="text-xs font-medium text-muted-foreground">主题配置</label>
        {preset && (
          <button
            onClick={resetToPreset}
            className="text-[10px] text-muted-foreground hover:text-foreground underline"
          >
            重置为预设
          </button>
        )}
      </div>

      <div className="space-y-2">
        <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">颜色</label>
        <div className="grid grid-cols-2 gap-2">
          {COLOR_FIELDS.map(({ key, label }) => (
            <div key={key} className="flex items-center gap-2">
              <input
                type="color"
                value={theme[key] as string}
                onChange={(e) => updateTheme({ [key]: e.target.value })}
                className="size-6 rounded cursor-pointer border border-border"
              />
              <span className="text-xs text-muted-foreground truncate">{label}</span>
            </div>
          ))}
        </div>
      </div>

      <div>
        <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">字体</label>
        <select
          value={theme.fontFamily}
          onChange={(e) => updateTheme({ fontFamily: e.target.value })}
          className="w-full mt-1 rounded-lg border border-border bg-background px-2 py-1.5 text-xs"
        >
          <option value="ui-sans-serif, system-ui">无衬线 (默认)</option>
          <option value="ui-serif, Georgia">衬线</option>
          <option value="ui-monospace, monospace">等宽</option>
        </select>
      </div>

      <div className="space-y-2">
        <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">字号</label>
        {([
          { key: "sidebarTitle" as const, label: "侧边栏标题" },
          { key: "sidebarItemTitle" as const, label: "侧边栏条目" },
          { key: "sidebarBody" as const, label: "侧边栏正文" },
          { key: "mainTitle" as const, label: "主区标题" },
          { key: "mainItemTitle" as const, label: "主区条目" },
          { key: "mainBody" as const, label: "主区正文" },
        ]).map(({ key, label }) => (
          <div key={key} className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground w-20">{label}</span>
            <input
              type="range"
              min={9}
              max={24}
              value={theme.fontSize[key]}
              onChange={(e) =>
                updateTheme({
                  fontSize: { ...theme.fontSize, [key]: Number(e.target.value) },
                })
              }
              className="flex-1"
            />
            <span className="text-xs text-muted-foreground w-6 text-right">{theme.fontSize[key]}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
