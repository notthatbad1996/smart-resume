import { useSettingsStore } from "@/store/settings-store"
import { useResumeStore } from "@/store/resume-store"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { registry } from "@/ai"
import { exportAllToFile, importResumeFromFile } from "@/lib/import-export"
import {
  Download,
  Upload,
  Thermometer,
  Key,
  Globe,
  Cpu,
  Database,
  Sparkles,
  ExternalLink,
  Check,
} from "lucide-react"
import { toast } from "sonner"
import { useState } from "react"

export function SettingsPage() {
  const {
    provider,
    model,
    temperature,
    apiKeys,
    baseUrls,
    setApiKey,
    setBaseUrl,
    setProvider,
    setModel,
    setTemperature,
  } = useSettingsStore()
  const resumes = useResumeStore((s) => s.resumes)
  const addResume = useResumeStore((s) => s.addResume)
  const currentProvider = registry.get(provider)
  const baseUrlPlaceholder = currentProvider?.defaultBaseUrl ?? "https://api.openai.com/v1"
  const [validating, setValidating] = useState(false)
  const [valid, setValid] = useState<boolean | null>(null)

  const handleImport = async () => {
    const r = await importResumeFromFile()
    if (r) {
      await addResume({ ...r, id: crypto.randomUUID() })
      toast.success("导入成功")
    } else {
      toast.error("文件格式有误,请检查文件")
    }
  }

  const tempPercent = ((temperature - 0) / (2 - 0)) * 100

  const handleValidate = async () => {
    const key = apiKeys[provider]
    if (!key) {
      toast.error("请先填写 API Key")
      return
    }
    setValidating(true)
    setValid(null)
    try {
      const ok = await currentProvider.validateKey(key, baseUrls[provider])
      setValid(ok)
      toast[ok ? "success" : "error"](ok ? "API Key 有效" : "API Key 无效或无法连接")
    } catch (e) {
      setValid(false)
      toast.error("校验失败")
    } finally {
      setValidating(false)
    }
  }

  return (
    <div className="max-w-3xl mx-auto px-6 py-8 space-y-6">
      {/* 标题 */}
      <div>
        <div className="text-[11px] uppercase tracking-[0.2em] text-accent font-semibold mb-2">
          Settings
        </div>
        <h1 className="font-display text-3xl text-foreground tracking-tight">偏好设置</h1>
        <p className="text-sm text-muted-foreground mt-1.5">
          配置 AI 提供商、管理本地数据, 你的设置只保存在浏览器中。
        </p>
      </div>

      {/* AI 配置 */}
      <Card className="border-border/60">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <span className="size-7 rounded-lg bg-accent/10 flex items-center justify-center">
              <Sparkles className="size-3.5 text-accent" />
            </span>
            AI 提供商
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <Field
            icon={Cpu}
            label="提供商"
            description="支持任意 OpenAI 兼容端点"
          >
            <Select value={provider} onValueChange={(value) => setProvider(value as string)}>
              <SelectTrigger className="max-w-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {registry.list().map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field icon={Sparkles} label="模型">
            <Input
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="gpt-4o"
              className="max-w-xs font-mono"
            />
          </Field>

          <Field
            icon={Key}
            label="API Key"
            description="本地存储, 不会上传到任何服务器"
          >
            <div className="flex gap-2 max-w-md">
              <Input
                type="password"
                value={apiKeys[provider] ?? ""}
                onChange={(e) => setApiKey(provider, e.target.value)}
                placeholder="sk-..."
                className="font-mono"
              />
              <Button
                variant="outline"
                onClick={handleValidate}
                disabled={validating}
                className="shrink-0"
              >
                {validating ? (
                  "校验中…"
                ) : valid === true ? (
                  <>
                    <Check className="size-3.5 text-success" />
                    有效
                  </>
                ) : valid === false ? (
                  "重新校验"
                ) : (
                  "测试连接"
                )}
              </Button>
            </div>
          </Field>

          <Field
            icon={Globe}
            label="Base URL"
            description="留空使用默认"
          >
            <div className="space-y-2 max-w-md">
              <Input
                value={baseUrls[provider] ?? ""}
                onChange={(e) => setBaseUrl(provider, e.target.value)}
                placeholder={baseUrlPlaceholder}
                className="font-mono text-xs"
              />
              <p className="text-xs text-muted-foreground leading-relaxed">
                走本地代理转发, 避免浏览器跨域。任意 OpenAI 兼容端点均可, 例如
                <code className="mx-1 px-1.5 py-0.5 bg-muted rounded text-[10px]">
                  https://api.openai.com/v1
                </code>
                <code className="mx-1 px-1.5 py-0.5 bg-muted rounded text-[10px]">
                  https://api.deepseek.com/v1
                </code>
                <a
                  href="https://github.com"
                  target="_blank"
                  rel="noopener"
                  className="inline-flex items-center gap-0.5 ml-1 text-accent hover:underline"
                >
                  查看文档
                  <ExternalLink className="size-2.5" />
                </a>
              </p>
            </div>
          </Field>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="flex items-center gap-1.5 text-sm">
                <Thermometer className="size-3.5 text-muted-foreground" />
                温度
              </Label>
              <span className="text-sm font-mono tabular-nums text-foreground">{temperature.toFixed(1)}</span>
            </div>
            <div className="relative h-2 max-w-md">
              <div className="absolute inset-0 rounded-full bg-muted" />
              <div
                className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-primary to-accent transition-all duration-150"
                style={{ width: `${tempPercent}%` }}
              />
              <input
                type="range"
                min={0}
                max={2}
                step={0.1}
                value={temperature}
                onChange={(e) => setTemperature(Number(e.target.value))}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              <div
                className="absolute top-1/2 -translate-y-1/2 size-4 rounded-full bg-card border-2 border-accent shadow-sm pointer-events-none transition-all duration-150"
                style={{ left: `calc(${tempPercent}% - 8px)` }}
              />
            </div>
            <div className="flex justify-between text-[10px] text-muted-foreground/60 max-w-md">
              <span>精确 (0)</span>
              <span>均衡 (1)</span>
              <span>创造 (2)</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 数据管理 */}
      <Card className="border-border/60">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <span className="size-7 rounded-lg bg-primary/10 flex items-center justify-center">
              <Database className="size-3.5 text-primary" />
            </span>
            数据管理
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid sm:grid-cols-2 gap-3">
            <Button
              variant="outline"
              onClick={() => exportAllToFile(resumes)}
              className="h-auto py-3 flex-col items-start gap-1"
            >
              <span className="flex items-center gap-1.5 text-sm font-medium">
                <Download className="size-4" />
                导出全部简历
              </span>
              <span className="text-[11px] text-muted-foreground font-normal">
                备份成 JSON 文件 ({resumes.length} 份)
              </span>
            </Button>
            <Button
              variant="outline"
              onClick={handleImport}
              className="h-auto py-3 flex-col items-start gap-1"
            >
              <span className="flex items-center gap-1.5 text-sm font-medium">
                <Upload className="size-4" />
                导入简历
              </span>
              <span className="text-[11px] text-muted-foreground font-normal">
                从 JSON 文件恢复
              </span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* 关于 */}
      <Card className="border-border/60 bg-gradient-to-br from-card to-secondary/30">
        <CardContent className="p-6">
          <div className="flex items-start gap-3">
            <div className="size-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
              <Sparkles className="size-5 text-primary" />
            </div>
            <div>
              <h3 className="font-display text-lg">Smart Resume</h3>
              <p className="text-sm text-muted-foreground mt-1 leading-relaxed">
                面向求职者的 AI 简历助手, 帮你管理多份简历, 配合 AI 智能优化, 让每一份投递都精准命中。
              </p>
              <p className="text-xs text-muted-foreground/70 mt-3">
                所有数据保存在本地浏览器 (IndexedDB), 不上传服务器, 隐私零外泄。
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function Field({
  icon: Icon,
  label,
  description,
  children,
}: {
  icon: typeof Key
  label: string
  description?: string
  children: React.ReactNode
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1.5">
        <Icon className="size-3.5 text-muted-foreground" />
        <Label className="text-sm font-medium">{label}</Label>
      </div>
      {children}
      {description && <p className="text-xs text-muted-foreground/80 leading-relaxed">{description}</p>}
    </div>
  )
}
