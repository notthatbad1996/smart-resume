import { useRef, useState, useEffect } from "react"
import { ResumeRenderer } from "@/components/template/TemplatePreview"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Maximize2, ZoomIn } from "lucide-react"
import { cn } from "@/lib/utils"
import type { Resume } from "@/types/resume"

const GUTTER = 24 // 纸张左右留白 (px)
const TOP_PAD = 16 // 顶部留白 (px)

interface LivePreviewProps {
  resume: Resume | null
  templateId: string
  activeSectionIndex?: number
}

export function LivePreview({
  resume,
  templateId,
  activeSectionIndex,
}: LivePreviewProps) {
  const wrapperRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const [mode, setMode] = useState<"fit" | "full">("fit")
  const [fitScale, setFitScale] = useState(1)
  const [fitHeight, setFitHeight] = useState<number | undefined>()

  useEffect(() => {
    const wrapper = wrapperRef.current
    const content = contentRef.current
    if (!wrapper || !content) return

    const update = () => {
      const w = wrapper.clientWidth
      const cw = content.scrollWidth
      if (cw > 0) {
        const s = Math.min(1, Math.max(0.01, (w - GUTTER) / cw))
        setFitScale(s)
        setFitHeight(content.scrollHeight * s + TOP_PAD)
      }
    }

    update()

    const ro = new ResizeObserver(update)
    ro.observe(wrapper)
    ro.observe(content)

    return () => ro.disconnect()
  }, [resume, templateId])

  if (!resume) {
    return (
      <div className="h-full flex items-center justify-center text-muted-foreground text-sm">
        暂无简历数据
      </div>
    )
  }

  const scale = mode === "fit" ? fitScale : 1

  return (
    <div className="relative h-full flex flex-col">
      <ScrollArea className="flex-1 bg-secondary/30">
        <div
          ref={wrapperRef}
          className={cn("relative", mode === "fit" && "overflow-hidden")}
          style={{
            height: mode === "fit" ? (fitHeight ?? "auto") : "auto",
            paddingTop: TOP_PAD,
          }}
        >
          <div
            ref={contentRef}
            className="origin-top-left shadow-[0_2px_16px_rgb(0_0_0/0.10)] ring-1 ring-black/5"
            style={{
              width: "210mm",
              marginLeft: GUTTER / 2,
              marginRight: GUTTER / 2,
              transform: `scale(${scale})`,
            }}
          >
            <ResumeRenderer
              resume={resume}
              templateId={templateId}
              activeSectionIndex={activeSectionIndex}
            />
          </div>
        </div>
      </ScrollArea>

      {/* 缩放控制: 适应宽度 / 实际大小 */}
      <div className="absolute bottom-4 right-4 z-10 inline-flex items-center rounded-lg border border-border/60 bg-card/95 backdrop-blur shadow-md p-0.5">
        <button
          onClick={() => setMode("fit")}
          title="适应宽度"
          aria-label="适应宽度"
          className={cn(
            "size-7 rounded-md flex items-center justify-center transition-colors",
            mode === "fit"
              ? "bg-accent/15 text-accent"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          <Maximize2 className="size-3.5" />
        </button>
        <button
          onClick={() => setMode("full")}
          title="实际大小 (100%)"
          aria-label="实际大小 (100%)"
          className={cn(
            "size-7 rounded-md flex items-center justify-center transition-colors",
            mode === "full"
              ? "bg-accent/15 text-accent"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          <ZoomIn className="size-3.5" />
        </button>
      </div>
    </div>
  )
}
