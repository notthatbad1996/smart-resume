import { Check, FileText } from "lucide-react"
import { TEMPLATES, getTemplate } from "./index"
import type { Resume } from "@/types/resume"
import { cn } from "@/lib/utils"

interface TemplateGalleryProps {
  resume: Resume
  selectedId: string
  onSelect: (id: string) => void
  className?: string
  variant?: "default" | "compact"
}

const TEMPLATE_META: Record<
  string,
  { tagline: string; bestFor: string; emoji: string }
> = {
  classic: {
    tagline: "经典通用, 适合大多数行业",
    bestFor: "技术 / 金融 / 教育",
    emoji: "📄",
  },
  modern: {
    tagline: "现代专业, 视觉冲击力强",
    bestFor: "互联网 / 创意 / 设计",
    emoji: "✨",
  },
  minimal: {
    tagline: "极简优雅, 突出内容本身",
    bestFor: "学术 / 研究 / 咨询",
    emoji: "🪶",
  },
}

export function TemplateGallery({
  resume,
  selectedId,
  onSelect,
  className,
  variant = "default",
}: TemplateGalleryProps) {
  return (
    <div
      className={cn(
        "grid gap-3",
        variant === "compact" ? "grid-cols-1 sm:grid-cols-3" : "grid-cols-1 md:grid-cols-3",
        className,
      )}
    >
      {TEMPLATES.map((t) => {
        const Template = getTemplate(t.id)?.component ?? TEMPLATES[0].component
        const meta = TEMPLATE_META[t.id] ?? { tagline: "", bestFor: "", emoji: "" }
        const active = t.id === selectedId
        return (
          <button
            key={t.id}
            onClick={() => onSelect(t.id)}
            className={cn(
              "group relative card-elevated rounded-xl overflow-hidden text-left transition-all",
              active
                ? "ring-2 ring-accent shadow-lg"
                : "hover:shadow-md hover:-translate-y-0.5",
            )}
          >
            {/* 缩略图 */}
            <div className="relative h-48 bg-secondary/30 overflow-hidden">
              <div
                className={cn(
                  "absolute inset-0 origin-top-left pointer-events-none select-none transition-transform",
                  "scale-[0.30] w-[333%]",
                )}
                style={{ height: 500 }}
              >
                <Template resume={resume} />
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-card/80 via-card/20 to-transparent pointer-events-none" />
              {active && (
                <div className="absolute top-3 right-3 size-7 rounded-full bg-accent text-accent-foreground flex items-center justify-center shadow-md">
                  <Check className="size-4" strokeWidth={3} />
                </div>
              )}
              <div className="absolute bottom-3 left-3 flex items-center gap-1.5 bg-card/90 backdrop-blur rounded-full px-2.5 py-1 shadow-sm">
                <span className="text-sm">{meta.emoji}</span>
                <span className="text-xs font-semibold">{t.name}</span>
              </div>
            </div>

            {/* 描述 */}
            <div className="p-3 border-t border-border/60 bg-card">
              <p className="text-xs text-foreground/80 leading-relaxed mb-1.5">
                {meta.tagline}
              </p>
              <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                <FileText className="size-2.5" />
                <span>适合: {meta.bestFor}</span>
              </div>
            </div>
          </button>
        )
      })}
    </div>
  )
}
