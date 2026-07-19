import { useRef, useState, useEffect } from "react"
import { ResumeRenderer } from "@/components/template/TemplatePreview"
import { ScrollArea } from "@/components/ui/scroll-area"
import type { Resume } from "@/types/resume"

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
  const [scale, setScale] = useState(1)
  const [wrapperHeight, setWrapperHeight] = useState<number | undefined>()

  useEffect(() => {
    const wrapper = wrapperRef.current
    const content = contentRef.current
    if (!wrapper || !content) return

    const update = () => {
      const w = wrapper.clientWidth
      const cw = content.scrollWidth
      if (cw > 0) {
        const s = Math.min(1, w / cw)
        setScale(s)
        setWrapperHeight(content.scrollHeight * s)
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

  return (
    <div className="h-full flex flex-col">
      <ScrollArea className="flex-1 bg-white dark:bg-card">
        <div
          ref={wrapperRef}
          className="relative overflow-hidden"
          style={{ height: wrapperHeight ?? "auto" }}
        >
          <div
            ref={contentRef}
            className="origin-top-left"
            style={{
              width: "210mm",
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
    </div>
  )
}
