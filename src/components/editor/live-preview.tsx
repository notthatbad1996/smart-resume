import { useRef, useState, useEffect } from "react"
import { ResumeRenderer } from "@/components/template/TemplatePreview"
import { ScrollArea } from "@/components/ui/scroll-area"
import type { Resume } from "@/types/resume"

const GUTTER = 24
const TOP_PAD = 16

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
  const containerRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const [fitScale, setFitScale] = useState(1)
  const [fitHeight, setFitHeight] = useState<number | undefined>()
  const [ready, setReady] = useState(false)
  const updateRef = useRef<() => void>()

  useEffect(() => {
    const container = containerRef.current
    const content = contentRef.current
    if (!container || !content) return

    updateRef.current = () => {
      const cw = content.scrollWidth
      const ch = content.scrollHeight
      if (cw > 0 && ch > 0) {
        const vw = container.clientWidth
        const vh = container.clientHeight
        const sx = Math.max(0.01, (vw - GUTTER) / cw)
        const sy = Math.max(0.01, (vh - TOP_PAD) / ch)
        const s = Math.min(1, sx, sy)
        setFitScale((prev) => (Math.abs(prev - s) > 0.001 ? s : prev))
        setFitHeight((prev) => (prev !== ch * s + TOP_PAD ? ch * s + TOP_PAD : prev))
        setReady(true)
      }
    }

    const ro = new ResizeObserver(updateRef.current)
    ro.observe(container)
    ro.observe(content)
    updateRef.current()

    return () => ro.disconnect()
  }, [])

  // 内容变化后触发重新测量，但不重建 ResizeObserver
  useEffect(() => {
    requestAnimationFrame(() => updateRef.current?.())
  }, [resume, templateId])

  if (!resume) {
    return (
      <div className="h-full flex items-center justify-center text-muted-foreground text-sm">
        暂无简历数据
      </div>
    )
  }

  return (
    <div ref={containerRef} className="relative h-full flex flex-col">
      <ScrollArea className="flex-1 bg-secondary/30">
        <div
          className="relative overflow-hidden transition-opacity duration-150"
          style={{ height: fitHeight ?? "auto", paddingTop: TOP_PAD, opacity: ready ? 1 : 0 }}
        >
          <div
            ref={contentRef}
            className="origin-top-left shadow-[0_2px_16px_rgb(0_0_0/0.10)] ring-1 ring-black/5"
            style={{
              width: "210mm",
              marginLeft: GUTTER / 2,
              marginRight: GUTTER / 2,
              transform: `scale(${fitScale})`,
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
    </div>
  )
}
