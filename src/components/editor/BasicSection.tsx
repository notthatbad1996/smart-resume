import { useState } from "react"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { X, Plus, Link2, Check, AlertCircle, User, FileText, AtSign, Lightbulb } from "lucide-react"
import { TextareaWithAI } from "./textarea-with-ai"
import type { BasicInfo } from "@/types/resume"
import { cn } from "@/lib/utils"

interface BasicSectionProps {
  fields: BasicInfo
  onChange: (fields: BasicInfo) => void
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_RE = /^[+\d\s()-]{7,20}$/

function validateField(key: keyof BasicInfo, value: string): { valid: boolean; message?: string } {
  if (!value.trim()) return { valid: true }
  if (key === "email") {
    return EMAIL_RE.test(value)
      ? { valid: true }
      : { valid: false, message: "邮箱格式不正确, 应包含 @" }
  }
  if (key === "phone") {
    return PHONE_RE.test(value)
      ? { valid: true }
      : { valid: false, message: "手机号格式有误 (7-20 位数字)" }
  }
  return { valid: true }
}

export function BasicSection({ fields, onChange }: BasicSectionProps) {
  const [touched, setTouched] = useState<Record<string, boolean>>({})
  const set = (key: keyof BasicInfo, value: unknown) =>
    onChange({ ...fields, [key]: value as never })
  const markTouched = (key: string) => setTouched((t) => ({ ...t, [key]: true }))

  // 完成度计算
  const basicFieldsCount = 4
  const basicFilled = [
    fields.name?.trim(),
    fields.title?.trim(),
    fields.email?.trim(),
    fields.phone?.trim(),
  ].filter(Boolean).length

  const summaryLen = (fields.summary ?? "").trim().length
  const summaryOk = summaryLen >= 30 && summaryLen <= 200

  const linksCount = fields.links.filter((l) => l.label.trim() || l.url.trim()).length

  return (
    <div className="space-y-5">
      {/* === 子组 1: 基本信息 === */}
      <FieldGroup
        icon={User}
        title="基本信息"
        description="招聘方最先看到的"
        count={`${basicFilled}/${basicFieldsCount}`}
        complete={basicFilled === basicFieldsCount}
      >
        <div className="grid grid-cols-2 gap-3">
          <SmartField
            label="姓名"
            required
            value={fields.name ?? ""}
            placeholder="张三"
            onChange={(v) => set("name", v)}
            onBlur={() => markTouched("name")}
            error={touched.name && !fields.name?.trim() ? "必填" : undefined}
            success={!!fields.name?.trim()}
          />
          <SmartField
            label="求职意向"
            required
            value={fields.title ?? ""}
            placeholder="高级前端工程师"
            onChange={(v) => set("title", v)}
            onBlur={() => markTouched("title")}
            error={touched.title && !fields.title?.trim() ? "必填" : undefined}
            success={!!fields.title?.trim()}
          />
          <SmartField
            label="邮箱"
            required
            type="email"
            icon={AtSign}
            value={fields.email ?? ""}
            placeholder="hello@example.com"
            onChange={(v) => set("email", v)}
            onBlur={() => markTouched("email")}
            validate={(v) => validateField("email", v)}
            touched={touched.email}
            success={touched.email && validateField("email", fields.email ?? "").valid && !!fields.email?.trim()}
          />
          <SmartField
            label="手机"
            required
            value={fields.phone ?? ""}
            placeholder="+86 138 0000 0000"
            onChange={(v) => set("phone", v)}
            onBlur={() => markTouched("phone")}
            validate={(v) => validateField("phone", v)}
            touched={touched.phone}
            success={touched.phone && validateField("phone", fields.phone ?? "").valid && !!fields.phone?.trim()}
          />
          <SmartField
            label="所在地"
            value={fields.location ?? ""}
            placeholder="北京 / 杭州 / 远程"
            onChange={(v) => set("location", v)}
            className="col-span-2"
          />
        </div>
      </FieldGroup>

      {/* === 子组 2: 个人简介 === */}
      <FieldGroup
        icon={FileText}
        title="个人简介"
        description="2-3 句话讲清你是谁, 你的核心能力"
        count={summaryLen === 0 ? "空" : `${summaryLen} 字`}
        complete={summaryOk}
        completeHint="长度合适"
      >
        <TextareaWithAI
          value={fields.summary ?? ""}
          onChange={(v) => set("summary", v)}
          rows={4}
          placeholder="例如: 5 年前端经验, 专注 React 生态与性能优化, 主导过日活百万级产品的架构升级, 期望在贵公司继续深耕 ToB 方向..."
          className="resize-y leading-relaxed"
        />
        <SummaryHint summary={fields.summary ?? ""} />
      </FieldGroup>

      {/* === 子组 3: 社交链接 === */}
      <FieldGroup
        icon={Link2}
        title="社交链接"
        description="GitHub / 掘金 / 博客 / 作品集等"
        count={`${linksCount} 项`}
        complete={linksCount > 0}
        completeHint={linksCount > 0 ? `${linksCount} 个链接` : "可选, 强烈建议加"}
      >
        <div className="space-y-2">
          {fields.links.map((link, i) => (
            <div key={i} className="flex gap-2">
              <Input
                placeholder="标签 (如 GitHub)"
                value={link.label}
                onChange={(e) => {
                  const next = [...fields.links]
                  next[i] = { ...link, label: e.target.value }
                  set("links", next)
                }}
                className="max-w-[140px]"
              />
              <Input
                placeholder="https://..."
                value={link.url}
                onChange={(e) => {
                  const next = [...fields.links]
                  next[i] = { ...link, url: e.target.value }
                  set("links", next)
                }}
                className="flex-1 font-mono text-xs"
              />
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => set("links", fields.links.filter((_, j) => j !== i))}
                className="text-muted-foreground hover:text-destructive shrink-0"
                title="删除"
              >
                <X className="size-3.5" />
              </Button>
            </div>
          ))}
          <Button
            variant="outline"
            size="sm"
            onClick={() => set("links", [...fields.links, { label: "", url: "" }])}
            className="w-full border-dashed"
          >
            <Plus className="size-3.5" />
            添加链接
          </Button>
        </div>
      </FieldGroup>
    </div>
  )
}

function FieldGroup({
  icon: Icon,
  title,
  description,
  count,
  complete,
  completeHint,
  children,
}: {
  icon: typeof User
  title: string
  description: string
  count: string
  complete?: boolean
  completeHint?: string
  children: React.ReactNode
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2.5">
        <div
          className={cn(
            "size-7 rounded-md flex items-center justify-center shrink-0",
            complete ? "bg-success/15 text-success" : "bg-secondary text-muted-foreground",
          )}
        >
          {complete ? <Check className="size-3.5" /> : <Icon className="size-3.5" />}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline gap-2">
            <span className="text-sm font-semibold text-foreground">{title}</span>
            {complete && (
              <span className="text-[10px] font-medium text-success">已完善</span>
            )}
          </div>
          <div className="text-[10px] text-muted-foreground">{description}</div>
        </div>
        <div
          className={cn(
            "text-[10px] font-mono px-1.5 py-0.5 rounded shrink-0",
            complete
              ? "bg-success/15 text-success"
              : "bg-secondary text-muted-foreground",
          )}
        >
          {complete && completeHint ? completeHint : count}
        </div>
      </div>
      {children}
    </div>
  )
}

function SmartField({
  label,
  value,
  placeholder,
  onChange,
  onBlur,
  type = "text",
  required,
  error,
  success,
  validate,
  touched: _touched,
  className,
  icon: Icon,
}: {
  label: string
  value: string
  placeholder?: string
  onChange: (v: string) => void
  onBlur?: () => void
  type?: string
  required?: boolean
  error?: string
  success?: boolean
  validate?: (v: string) => { valid: boolean; message?: string }
  touched?: boolean
  className?: string
  icon?: typeof User
}) {
  const validation = validate?.(value)
  const showError = error ?? (validate && validation && !validation.valid ? validation.message : undefined)
  const showSuccess = success && !showError

  return (
    <div className={cn("space-y-1.5", className)}>
      <div className="flex items-center justify-between">
        <Label className="text-xs text-foreground/80 flex items-center gap-1">
          {label}
          {required && <span className="text-destructive">*</span>}
        </Label>
        {showError && (
          <span className="text-[10px] text-destructive inline-flex items-center gap-0.5">
            <AlertCircle className="size-2.5" />
            {showError}
          </span>
        )}
      </div>
      <div className="relative">
        {Icon && (
          <Icon className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground/60 pointer-events-none" />
        )}
        <Input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
          placeholder={placeholder}
          className={cn(
            Icon && "pl-8",
            showError && "border-destructive ring-1 ring-destructive/20",
            showSuccess && "border-success/50 ring-1 ring-success/20",
          )}
        />
        {showSuccess && (
          <Check className="absolute right-2.5 top-1/2 -translate-y-1/2 size-3.5 text-success" />
        )}
      </div>
    </div>
  )
}

function SummaryHint({ summary }: { summary: string }) {
  const len = summary.trim().length
  if (len === 0) {
    return (
      <p className="text-[10px] text-muted-foreground/70 mt-1.5">
        <Lightbulb className="inline size-3 text-warning -mt-0.5" /> 建议写 30-200 字, 太短显得敷衍, 太长也没人看
      </p>
    )
  }
  const tooShort = len < 30
  const good = len >= 30 && len <= 200
  const tooLong = len > 200
  return (
    <div className="flex items-center justify-between gap-1.5 mt-1.5 text-[10px]">
      <div className="flex items-center gap-1.5">
        {tooShort && (
          <>
            <AlertCircle className="size-2.5 text-warning" />
            <span className="text-warning">建议至少 30 字 ({len}/30)</span>
          </>
        )}
        {good && (
          <>
            <Check className="size-2.5 text-success" />
            <span className="text-success">长度合适</span>
          </>
        )}
        {tooLong && (
          <>
            <AlertCircle className="size-2.5 text-warning" />
            <span className="text-warning">可能偏长, 建议精简 ({len}字)</span>
          </>
        )}
      </div>
      <span className="text-muted-foreground/60 font-mono">{len}/200</span>
    </div>
  )
}
