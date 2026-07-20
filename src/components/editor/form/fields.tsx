import type { ReactNode, ComponentType } from "react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { MonthPicker } from "@/components/ui/date-picker"
import { Textarea } from "@/components/ui/textarea"
import { TagInput } from "@/components/app/tag-input"
import { BulletEditor } from "../BulletEditor"
import { Check } from "lucide-react"

export type FieldDef = {
  key: string
  label: string
  span?: 1 | 2
  placeholder?: string
  required?: boolean
  allowPresent?: boolean
  useAI?: boolean
  emptyDraft?: boolean
  rows?: number
} & (
  | { type: "text" }
  | { type: "month" }
  | { type: "bullets" }
  | { type: "tags" }
  | { type: "textarea" }
)

interface FieldRendererProps {
  field: FieldDef
  value: unknown
  onChange: (value: unknown) => void
  resumeId?: string
  target?: { sectionIndex: number; itemIndex: number }
}

export function FieldRenderer({ field, value, onChange, resumeId, target }: FieldRendererProps) {
  return (
    <div className={field.span === 2 ? "col-span-1 sm:col-span-2" : ""}>
      <Label className="text-[11px] text-muted-foreground mb-1 block">
        {field.label}
        {field.required && <span className="text-destructive ml-0.5">*</span>}
      </Label>
      <InnerField field={field} value={value} onChange={onChange} resumeId={resumeId} target={target} />
    </div>
  )
}

function InnerField({ field, value, onChange, resumeId, target }: FieldRendererProps) {
  switch (field.type) {
    case "text":
      return <Input value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} placeholder={field.placeholder} />
    case "month":
      return <MonthPicker value={String(value ?? "")} onChange={(v) => onChange(v)} placeholder={field.placeholder} allowPresent={field.allowPresent} />
    case "textarea":
      return <Textarea value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} placeholder={field.placeholder} rows={field.rows ?? 2} className="resize-y leading-relaxed" />
    case "bullets":
      return (
        <div className="space-y-1.5">
          <BulletEditor
            bullets={(value as string[]) ?? []}
            onChange={(bullets) => onChange(bullets)}
            placeholder={field.placeholder}
            resumeId={resumeId}
            target={target}
          />
        </div>
      )
    case "tags":
      return (
        <TagInput
          value={(value as string[]) ?? []}
          onChange={(tags) => onChange(tags)}
          placeholder={field.placeholder}
        />
      )
  }
}

export function FieldGroup({ icon: Icon, title, description, count, complete, hideHeader = false, children }: {
  icon: ComponentType<{ className?: string }>
  title: string
  description: string
  count: string
  complete?: boolean
  hideHeader?: boolean
  children: ReactNode
}) {
  return (
    <div className="space-y-3">
      {!hideHeader && (
        <div className="flex items-center gap-2.5">
          <div className={`size-7 rounded-md flex items-center justify-center shrink-0 ${complete ? "bg-success/15 text-success" : "bg-secondary text-muted-foreground"}`}>
            {complete ? <Check className="size-3.5" /> : <Icon className="size-3.5" />}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-baseline gap-2">
              <span className="text-sm font-semibold text-foreground">{title}</span>
              {complete && <span className="text-[10px] font-medium text-success">已完善</span>}
            </div>
            <div className="text-[10px] text-muted-foreground">{description}</div>
          </div>
          <div className={`text-[10px] font-mono px-1.5 py-0.5 rounded shrink-0 ${complete ? "bg-success/15 text-success" : "bg-secondary text-muted-foreground"}`}>
            {count}
          </div>
        </div>
      )}
      {children}
    </div>
  )
}
