import type { Resume } from "@/types/resume"
import type { ThemeConfig, Skeleton } from "@/components/template/types"
import { useResumeStore } from "@/store/resume-store"
import { resolveSkeleton, resolveLayout, resolveTheme } from "@/components/template/resolver"
import { PRESETS, getDefaultPlacement } from "@/components/template/presets"
import { Settings2, Palette, Layout } from "lucide-react"

interface Props {
  resume: Resume
  onTemplateChange: (id: string) => void
}

const COLOR_FIELDS: { key: keyof ThemeConfig; label: string }[] = [
  { key: "sidebarBg", label: "侧边栏背景" },
  { key: "sidebarText", label: "侧边栏文字" },
  { key: "sidebarAccent", label: "侧边栏强调" },
  { key: "mainBg", label: "主区背景" },
  { key: "mainText", label: "主区文字" },
  { key: "accentColor", label: "强调色" },
]

const TEMPLATE_INFO: Record<string, { label: string; desc: string }> = {
  classic: { label: "经典", desc: "传统布局，适合多数行业" },
  modern: { label: "现代", desc: "侧边栏设计，视觉冲击力强" },
  minimal: { label: "简约", desc: "极简风格，突出内容" },
}

export function DesignPanel({ resume, onTemplateChange }: Props) {
  const editResume = useResumeStore((s) => s.editResume)
  const skeleton = resolveSkeleton(resume.meta)
  const layout = resolveLayout(resume.meta)
  const theme = resolveTheme(resume.meta)
  const preset = PRESETS[resume.meta.templateId]

  const updateMeta = (patch: Partial<Resume["meta"]>) => {
    editResume({
      ...resume,
      meta: { ...resume.meta, ...patch, updatedAt: new Date().toISOString() },
    })
  }

  const updateTheme = (patch: Partial<ThemeConfig>) => {
    updateMeta({ theme: { ...theme, ...patch } })
  }

  const setSkeleton = (s: Skeleton) => {
    updateMeta({
      skeleton: s,
      layout: { ...layout, placement: getDefaultPlacement(resume.sections, s) },
    })
  }

  const setColumnRatio = (leftPct: number) => {
    updateMeta({
      layout: { ...layout, columns: { left: { width: leftPct }, right: { width: 100 - leftPct } } },
    })
  }

  const moveSection = (sectionId: string, toColumn: "left" | "right") => {
    const target = layout.placement.filter((p) => p.column === toColumn)
    updateMeta({
      layout: {
        ...layout,
        placement: layout.placement.map((p) =>
          p.sectionId === sectionId ? { ...p, column: toColumn, order: target.length } : p,
        ),
      },
    })
  }

  const leftSections = layout.placement.filter((p) => p.column === "left").sort((a, b) => a.order - b.order)
  const rightSections = layout.placement.filter((p) => p.column === "right").sort((a, b) => a.order - b.order)
  const sectionTitles = new Map(resume.sections.map((s) => [s.id, s.title]))

  return (
    <div className="space-y-4 p-4 max-h-[70vh] overflow-y-auto">
      {/* 模板 */}
      <div>
        <div className="flex items-center gap-1.5 mb-2">
          <Settings2 className="size-3.5 text-muted-foreground" />
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">模板</span>
        </div>
        <div className="flex flex-col gap-1">
          {(["classic", "modern", "minimal"] as const).map((id) => {
            const info = TEMPLATE_INFO[id]
            const active = resume.meta.templateId === id
            return (
              <button
                key={id}
                onClick={() => onTemplateChange(id)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-left text-xs transition-all ${
                  active
                    ? "bg-accent/10 border border-accent/30 text-accent"
                    : "border border-transparent text-muted-foreground hover:bg-secondary/50"
                }`}
              >
                <span className={`size-4 rounded-full border-2 flex items-center justify-center ${active ? "border-accent" : "border-border"}`}>
                  {active && <span className="size-2 rounded-full bg-accent" />}
                </span>
                <span>
                  <div className="font-medium text-foreground">{info.label}</div>
                  <div className="text-[10px] text-muted-foreground">{info.desc}</div>
                </span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="h-px bg-border/60" />

      {/* 布局 */}
      <div>
        <div className="flex items-center gap-1.5 mb-2">
          <Layout className="size-3.5 text-muted-foreground" />
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">布局</span>
        </div>
        <div className="flex gap-2 mb-3">
          {(["1col", "2col"] as Skeleton[]).map((s) => (
            <button
              key={s}
              onClick={() => setSkeleton(s)}
              className={`flex-1 px-3 py-1.5 rounded-md text-xs font-medium border transition-all ${
                skeleton === s
                  ? "border-accent bg-accent/10 text-accent"
                  : "border-border text-muted-foreground hover:border-accent/40"
              }`}
            >
              {s === "1col" ? "单列" : "双列"}
            </button>
          ))}
        </div>

        {skeleton === "2col" && (
          <>
            <div className="mb-3">
              <label className="text-[11px] text-muted-foreground">
                侧边栏宽度: {layout.columns.left?.width ?? 30}%
              </label>
              <input
                type="range"
                min={20}
                max={50}
                value={layout.columns.left?.width ?? 30}
                onChange={(e) => setColumnRatio(Number(e.target.value))}
                className="w-full mt-0.5"
              />
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <div className="rounded-md border border-border/60 p-1.5 min-h-[60px]">
                <p className="text-[9px] text-muted-foreground mb-1 font-medium uppercase tracking-wider">侧边栏</p>
                <div className="space-y-0.5">
                  {leftSections.map((p) => (
                    <Chip key={p.sectionId} label={sectionTitles.get(p.sectionId) ?? ""}
                      onMove={() => moveSection(p.sectionId, "right")} dir="→" />
                  ))}
                </div>
              </div>
              <div className="rounded-md border border-border/60 p-1.5 min-h-[60px]">
                <p className="text-[9px] text-muted-foreground mb-1 font-medium uppercase tracking-wider">主区域</p>
                <div className="space-y-0.5">
                  {rightSections.map((p) => (
                    <Chip key={p.sectionId} label={sectionTitles.get(p.sectionId) ?? ""}
                      onMove={() => moveSection(p.sectionId, "left")} dir="←" />
                  ))}
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      <div className="h-px bg-border/60" />

      {/* 主题 */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5">
            <Palette className="size-3.5 text-muted-foreground" />
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">主题</span>
          </div>
          {preset && (
            <button onClick={() => updateMeta({ theme: undefined })}
              className="text-[10px] text-muted-foreground hover:text-foreground underline">
              重置
            </button>
          )}
        </div>

        <div className="space-y-2 mb-3">
          <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">颜色</label>
          <div className="grid grid-cols-2 gap-1.5">
            {COLOR_FIELDS.map(({ key, label }) => (
              <div key={key} className="flex items-center gap-1.5">
                <input type="color" value={theme[key] as string}
                  onChange={(e) => updateTheme({ [key]: e.target.value })}
                  className="size-5 rounded cursor-pointer border border-border" />
                <span className="text-[10px] text-muted-foreground truncate">{label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="mb-3">
          <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">字体</label>
          <select value={theme.fontFamily}
            onChange={(e) => updateTheme({ fontFamily: e.target.value })}
            className="w-full mt-0.5 rounded-md border border-border bg-background px-2 py-1 text-xs">
            <option value="ui-sans-serif, system-ui">无衬线</option>
            <option value="ui-serif, Georgia">衬线</option>
            <option value="ui-monospace, monospace">等宽</option>
          </select>
        </div>

        <div className="space-y-1.5">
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
              <span className="text-[10px] text-muted-foreground w-20 shrink-0">{label}</span>
              <input type="range" min={9} max={24}
                value={theme.fontSize[key]}
                onChange={(e) => updateTheme({ fontSize: { ...theme.fontSize, [key]: Number(e.target.value) } })}
                className="flex-1 h-4" />
              <span className="text-[10px] text-muted-foreground w-4 text-right">{theme.fontSize[key]}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function Chip({ label, onMove, dir }: { label: string; onMove: () => void; dir: string }) {
  return (
    <div className="flex items-center justify-between gap-1 px-1.5 py-0.5 rounded bg-secondary/40 text-[10px]">
      <span className="truncate">{label}</span>
      <button onClick={onMove} className="size-3.5 flex items-center justify-center rounded hover:bg-secondary text-muted-foreground/60 hover:text-foreground text-[9px]">
        {dir}
      </button>
    </div>
  )
}
