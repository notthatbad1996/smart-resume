import { useState, useEffect, useMemo, useRef, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { useResumeStore } from "@/store/resume-store"
import { useSettingsStore } from "@/store/settings-store"
import { useThemeStore } from "@/store/theme-store"
import { importResumeFromFile, exportAllToFile } from "@/lib/import-export"
import { TEMPLATES } from "@/components/template"
import { toast } from "sonner"
import {
  Search,
  FileText,
  Plus,
  Wand2,
  Upload,
  Download,
  Settings as SettingsIcon,
  Eye,
  FileEdit,
  LayoutDashboard,
  Moon,
  Sun,
  Key,
  Keyboard,
  type LucideIcon,
} from "lucide-react"
import { cn } from "@/lib/utils"

interface CommandItem {
  id: string
  label: string
  description?: string
  icon: LucideIcon
  shortcut?: string
  group: string
  perform: () => void | Promise<void>
  keywords?: string[]
  destructive?: boolean
}

interface CommandPaletteProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onOpenGenerate?: () => void
}

export function CommandPalette({ open, onOpenChange, onOpenGenerate }: CommandPaletteProps) {
  const navigate = useNavigate()
  const resumes = useResumeStore((s) => s.resumes)
  const setCurrent = useResumeStore((s) => s.setCurrent)
  const addResume = useResumeStore((s) => s.addResume)
  const setTemplateId = useSettingsStore((s) => s.setTemplateId)
  const apiKeys = useSettingsStore((s) => s.apiKeys)
  const provider = useSettingsStore((s) => s.provider)
  const dark = useThemeStore((s) => s.dark)
  const toggleTheme = useThemeStore((s) => s.toggle)

  const [query, setQuery] = useState("")
  const [activeIdx, setActiveIdx] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  const handleNewBlank = useCallback(async () => {
    const id = crypto.randomUUID()
    const now = new Date().toISOString()
    await addResume({
      id,
      name: "新简历",
      sections: [
        {
          kind: "basic",
          title: "基本信息",
          fields: {
            name: "",
            title: "",
            email: "",
            phone: "",
            location: "",
            links: [],
            summary: "",
          },
        },
        { kind: "experience", title: "工作经历", items: [] },
        { kind: "education", title: "教育背景", items: [] },
        { kind: "skill", title: "技能", items: [] },
      ],
      meta: { templateId: "classic", createdAt: now, updatedAt: now },
    })
    navigate(`/editor/${id}`)
  }, [addResume, navigate])

  // 构建命令列表
  const items = useMemo<CommandItem[]>(() => {
    const result: CommandItem[] = []

    // 简历
    resumes.forEach((r) => {
      result.push({
        id: `resume-${r.id}`,
        label: r.name,
        description: `${new Date(r.meta.updatedAt).toLocaleDateString("zh-CN", { month: "short", day: "numeric" })} 更新`,
        icon: FileText,
        group: "简历",
        perform: () => {
          setCurrent(r.id)
          navigate(`/editor/${r.id}`)
        },
        keywords: [r.name],
      })
    })

    // 快速操作
    result.push({
      id: "new-blank",
      label: "新建空白简历",
      description: "从零开始,完全自定义",
      icon: Plus,
      shortcut: "N",
      group: "操作",
      perform: handleNewBlank,
      keywords: ["创建", "空白", "新增"],
    })
    result.push({
      id: "generate",
      label: "一键生成示例简历",
      description: "选方向和年限, 立即获得完整样例",
      icon: Wand2,
      group: "操作",
      perform: () => {
        onOpenGenerate?.()
      },
      keywords: ["生成", "示例", "模板", "样例"],
    })
    result.push({
      id: "import",
      label: "导入 JSON 简历",
      icon: Upload,
      group: "操作",
      perform: async () => {
        const r = await importResumeFromFile()
        if (r) {
          await addResume({ ...r, id: crypto.randomUUID() })
          toast.success("导入成功")
        } else {
          toast.error("文件格式有误")
        }
      },
      keywords: ["导入", "恢复", "JSON"],
    })
    result.push({
      id: "export-all",
      label: "导出全部简历",
      description: `${resumes.length} 份简历打包为 JSON`,
      icon: Download,
      group: "操作",
      perform: () => {
        exportAllToFile(resumes)
        toast.success("已导出")
      },
      keywords: ["导出", "备份", "下载"],
    })

    // 模板
    TEMPLATES.forEach((t) => {
      result.push({
        id: `template-${t.id}`,
        label: `切换为 ${t.name} 模板`,
        description: t.id === "classic" ? "经典通用" : t.id === "modern" ? "现代专业" : "极简优雅",
        icon: LayoutDashboard,
        group: "模板",
        perform: () => {
          setTemplateId(t.id)
          toast.success(`已切换到 ${t.name} 模板`)
        },
        keywords: [t.name, "模板", t.id],
      })
    })

    // 导航
    result.push({
      id: "nav-dashboard",
      label: "我的简历",
      description: "管理所有简历",
      icon: LayoutDashboard,
      shortcut: "G H",
      group: "导航",
      perform: () => navigate("/"),
      keywords: ["首页", "dashboard", "列表"],
    })
    result.push({
      id: "nav-editor",
      label: "编辑器",
      description: "编辑当前简历",
      icon: FileEdit,
      shortcut: "G E",
      group: "导航",
      perform: () => {
        const r = getFirstResume()
        if (r) {
          setCurrent(r.id)
          navigate(`/editor/${r.id}`)
        } else {
          navigate("/")
        }
      },
      keywords: ["编辑", "editor"],
    })
    result.push({
      id: "nav-preview",
      label: "预览",
      description: "查看简历排版效果",
      icon: Eye,
      shortcut: "G P",
      group: "导航",
      perform: () => navigate("/preview"),
      keywords: ["预览", "preview", "打印"],
    })
    result.push({
      id: "nav-settings",
      label: "设置",
      description: "AI 配置、数据管理",
      icon: SettingsIcon,
      shortcut: "G S",
      group: "导航",
      perform: () => navigate("/settings"),
      keywords: ["设置", "settings", "配置"],
    })

    // 设置
    result.push({
      id: "toggle-theme",
      label: dark ? "切换为浅色模式" : "切换为深色模式",
      icon: dark ? Sun : Moon,
      group: "外观",
      perform: toggleTheme,
      keywords: ["主题", "深色", "浅色", "theme", "dark", "light"],
    })
    if (apiKeys[provider]) {
      result.push({
        id: "test-key",
        label: "测试 API Key",
        description: `当前 provider: ${provider}`,
        icon: Key,
        group: "AI",
        perform: async () => {
          navigate("/settings")
        },
        keywords: ["api", "key", "测试", "验证"],
      })
    }

    return result
  }, [resumes, setCurrent, navigate, setTemplateId, addResume, handleNewBlank, toggleTheme, dark, apiKeys, provider, onOpenGenerate])

  // 搜索过滤
  const filtered = useMemo(() => {
    if (!query.trim()) return items
    const q = query.toLowerCase()
    return items
      .map((item) => {
        const score =
          (item.label.toLowerCase().includes(q) ? 3 : 0) +
          (item.description?.toLowerCase().includes(q) ? 1 : 0) +
          (item.keywords?.some((k) => k.toLowerCase().includes(q)) ? 2 : 0) +
          (item.group.toLowerCase().includes(q) ? 1 : 0)
        return { item, score }
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((x) => x.item)
  }, [items, query])

  // 分组
  const grouped = useMemo(() => {
    const g: Record<string, CommandItem[]> = {}
    filtered.forEach((item) => {
      if (!g[item.group]) g[item.group] = []
      g[item.group].push(item)
    })
    return g
  }, [filtered])

  // 扁平索引 (用于键盘导航)
  const flatItems = filtered

  // 打开时重置
  useEffect(() => {
    if (open) {
      setQuery("")
      setActiveIdx(0)
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }, [open])

  // query 变化时重置选中
  useEffect(() => {
    setActiveIdx(0)
  }, [query])

  // 键盘导航
  useEffect(() => {
    if (!open) return
    const handler = (e: KeyboardEvent) => {
      if (e.key === "ArrowDown") {
        e.preventDefault()
        setActiveIdx((i) => Math.min(i + 1, flatItems.length - 1))
      } else if (e.key === "ArrowUp") {
        e.preventDefault()
        setActiveIdx((i) => Math.max(i - 1, 0))
      } else if (e.key === "Enter") {
        e.preventDefault()
        const item = flatItems[activeIdx]
        if (item) {
          item.perform()
          onOpenChange(false)
        }
      }
    }
    window.addEventListener("keydown", handler)
    return () => window.removeEventListener("keydown", handler)
  }, [open, flatItems, activeIdx, onOpenChange])

  // 滚动到选中项
  useEffect(() => {
    if (!listRef.current) return
    const active = listRef.current.querySelector("[data-active='true']")
    if (active) {
      active.scrollIntoView({ block: "nearest" })
    }
  }, [activeIdx])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-w-2xl p-0 overflow-hidden gap-0 top-[20vh] translate-y-0"
        showCloseButton={false}
      >
        <DialogTitle className="sr-only">命令面板</DialogTitle>
        {/* 搜索框 */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-border/60">
          <Search className="size-4 text-muted-foreground shrink-0" />
          <Input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索简历、操作或设置..."
            className="border-0 shadow-none focus-visible:ring-0 h-auto px-0 text-[15px] placeholder:text-muted-foreground/60"
          />
          <kbd className="hidden sm:inline-block text-[10px] font-mono text-muted-foreground bg-secondary px-1.5 py-0.5 rounded">
            ESC
          </kbd>
        </div>

        {/* 结果列表 */}
        <div ref={listRef} className="max-h-[55vh] overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <div className="py-16 text-center">
              <div className="text-sm text-muted-foreground mb-1">没有找到匹配项</div>
              <div className="text-[11px] text-muted-foreground/60">
                试试搜索"生成"、"导入"、"深色"等
              </div>
            </div>
          ) : (
            Object.entries(grouped).map(([group, groupItems]) => (
              <div key={group} className="mb-1">
                <div className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.15em] text-muted-foreground/70">
                  {group}
                </div>
                {groupItems.map((item) => {
                  const globalIdx = flatItems.indexOf(item)
                  const active = globalIdx === activeIdx
                  const Icon = item.icon
                  return (
                    <button
                      key={item.id}
                      data-active={active}
                      onClick={() => {
                        item.perform()
                        onOpenChange(false)
                      }}
                      onMouseMove={() => setActiveIdx(globalIdx)}
                      className={cn(
                        "w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm transition-colors",
                        active
                          ? "bg-primary text-primary-foreground"
                          : "text-foreground/80 hover:bg-secondary",
                      )}
                    >
                      <span
                        className={cn(
                          "size-7 rounded-md flex items-center justify-center shrink-0 transition-colors",
                          active
                            ? "bg-primary-foreground/15"
                            : "bg-secondary group-hover:bg-secondary/80",
                        )}
                      >
                        <Icon className="size-3.5" />
                      </span>
                      <span className="flex-1 text-left font-medium truncate">
                        {item.label}
                      </span>
                      {item.description && (
                        <span
                          className={cn(
                            "text-xs truncate hidden sm:inline-block",
                            active ? "text-primary-foreground/70" : "text-muted-foreground",
                          )}
                        >
                          {item.description}
                        </span>
                      )}
                      {item.shortcut && (
                        <kbd
                          className={cn(
                            "hidden md:inline-block text-[10px] font-mono px-1.5 py-0.5 rounded shrink-0",
                            active
                              ? "bg-primary-foreground/20 text-primary-foreground"
                              : "bg-secondary text-muted-foreground",
                          )}
                        >
                          {item.shortcut}
                        </kbd>
                      )}
                    </button>
                  )
                })}
              </div>
            ))
          )}
        </div>

        {/* 底部快捷键提示 */}
        <div className="flex items-center justify-between gap-4 px-4 py-2 border-t border-border/60 bg-secondary/30 text-[10px] text-muted-foreground">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <kbd className="font-mono bg-background border border-border/80 px-1 rounded">↑</kbd>
              <kbd className="font-mono bg-background border border-border/80 px-1 rounded">↓</kbd>
              选择
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="font-mono bg-background border border-border/80 px-1 rounded">↵</kbd>
              确认
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="font-mono bg-background border border-border/80 px-1 rounded">esc</kbd>
              关闭
            </span>
          </div>
          <span className="inline-flex items-center gap-1 text-muted-foreground/60">
            <Keyboard className="size-2.5" />
            Cmd/Ctrl + K
          </span>
        </div>
      </DialogContent>
    </Dialog>
  )
}
