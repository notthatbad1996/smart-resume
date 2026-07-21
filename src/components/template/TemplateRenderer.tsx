import type { Resume } from "@/types/resume"
import { resolveSkeleton, resolveLayout, resolveTheme } from "./resolver"
import { getDefaultPlacement } from "./presets"
import { OneColumnLayout } from "./layouts/OneColumnLayout"
import { TwoColumnLayout } from "./layouts/TwoColumnLayout"

interface Props {
  resume: Resume
  previewTemplateId?: string
}

export function TemplateRenderer({ resume, previewTemplateId }: Props) {
  const meta = previewTemplateId
    ? { ...resume.meta, templateId: previewTemplateId }
    : resume.meta

  const skeleton = resolveSkeleton(meta)
  let layout = resolveLayout(meta)
  const theme = resolveTheme(meta)

  if (layout.placement.length === 0) {
    layout = { ...layout, placement: getDefaultPlacement(resume.sections, skeleton) }
  }

  if (skeleton === "2col") {
    return <TwoColumnLayout resume={resume} layout={layout} theme={theme} />
  }
  return <OneColumnLayout resume={resume} layout={layout} theme={theme} />
}
