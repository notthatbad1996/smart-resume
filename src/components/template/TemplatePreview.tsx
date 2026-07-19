import { useRef, forwardRef, createContext } from "react"
import { useReactToPrint } from "react-to-print"
import { Button } from "@/components/ui/button"
import { Printer, Check } from "lucide-react"
import { TEMPLATES, getTemplate } from "./index"
import type { Resume } from "@/types/resume"
import { cn } from "@/lib/utils"

export const TemplateContext = createContext<{ activeSectionIndex?: number }>({})

interface TemplatePreviewProps {
  resume: Resume
  templateId: string
  onTemplateChange: (id: string) => void
  showSelector?: boolean
  showPrint?: boolean
  className?: string
  contentClassName?: string
}

export interface ResumeRendererProps {
  resume: Resume
  templateId: string
  activeSectionIndex?: number
}

export function ResumeRenderer({ resume, templateId, activeSectionIndex }: ResumeRendererProps) {
  const Template = getTemplate(templateId)?.component ?? TEMPLATES[0].component
  return (
    <TemplateContext.Provider value={{ activeSectionIndex }}>
      <Template resume={resume} />
    </TemplateContext.Provider>
  )
}

const PRINT_STYLE =
  "@page { margin: 0; size: A4; } html, body { margin: 0 !important; padding: 0 !important; } * { box-sizing: border-box; print-color-adjust: exact; -webkit-print-color-adjust: exact; }"

export const TemplatePreview = forwardRef<HTMLDivElement, TemplatePreviewProps>(
  function TemplatePreview(
    { resume, templateId, onTemplateChange, showSelector = true, showPrint = true, className, contentClassName },
    externalRef,
  ) {
    const internalRef = useRef<HTMLDivElement>(null)
    const contentRef = (externalRef as React.MutableRefObject<HTMLDivElement | null>) ?? internalRef
    const handlePrint = useReactToPrint({
      contentRef,
      pageStyle: PRINT_STYLE,
    })

    return (
      <div className={cn("space-y-3", className)}>
        {(showSelector || showPrint) && (
          <div className="flex items-center justify-between flex-wrap gap-2 no-print">
            {showSelector ? (
              <div className="flex gap-1.5 bg-secondary/50 p-1 rounded-lg">
                {TEMPLATES.map((t) => {
                  const active = t.id === templateId
                  return (
                    <button
                      key={t.id}
                      onClick={() => onTemplateChange(t.id)}
                      className={cn(
                        "relative px-3 py-1.5 rounded-md text-xs font-medium transition-all flex items-center gap-1.5",
                        active
                          ? "bg-card text-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {active && <Check className="size-3 text-accent" />}
                      {t.name}
                    </button>
                  )
                })}
              </div>
            ) : (
              <div />
            )}
            {showPrint && (
              <Button size="sm" variant="outline" onClick={() => handlePrint()}>
                <Printer className="size-3.5" />
                导出 PDF
              </Button>
            )}
          </div>
        )}

        {/* 装饰外层：仅供屏幕展示，不被 react-to-print 克隆 */}
        <div className="border border-border/60 rounded-xl overflow-hidden paper-shadow bg-white dark:bg-card">
          {/* 打印内层：react-to-print 克隆此 div，无 border/rounded/shadow */}
          <div
            ref={contentRef}
            className={cn("min-h-[297mm] flex flex-col", contentClassName)}
          >
            <div className="flex-1 basis-auto">
              <ResumeRenderer resume={resume} templateId={templateId} />
            </div>
          </div>
        </div>
      </div>
    )
  },
)
