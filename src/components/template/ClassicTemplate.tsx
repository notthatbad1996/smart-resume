import type { Resume, ResumeSection } from "@/types/resume"
import { classicTheme } from "./themes"
import { SectionView } from "./shared-views"

export function ClassicTemplate({ resume }: { resume: Resume }) {
  const basic = resume.sections.find((s) => s.kind === "basic")
  const otherSections = resume.sections.filter((s) => s.kind !== "basic")

  return (
    <div className="max-w-[210mm] mx-auto bg-white p-8 font-sans text-sm leading-relaxed min-h-[297mm] text-gray-900">
      {basic?.kind === "basic" && (
        <div className="text-center mb-6 border-b border-gray-200 pb-4">
          <h1 className="text-2xl font-bold text-gray-900">{basic.fields.name}</h1>
          <p className="text-lg text-gray-600 mt-1">{basic.fields.title}</p>
          <p className="text-xs text-gray-500 mt-1">
            {basic.fields.email} | {basic.fields.phone}
            {basic.fields.location ? ` | ${basic.fields.location}` : ""}
          </p>
          {basic.fields.links.length > 0 && (
            <p className="text-xs text-gray-500 mt-1">
              {basic.fields.links.map((l, i) => (
                <span key={i}>{i > 0 && " · "}{l.label}: {l.url}</span>
              ))}
            </p>
          )}
          {basic.fields.summary && (
            <p className="text-xs mt-3 text-gray-700 max-w-xl mx-auto leading-relaxed">
              {basic.fields.summary}
            </p>
          )}
        </div>
      )}

      {otherSections.map((s, i) => (
        <SectionView key={`${s.kind}-${i}`} section={s} theme={classicTheme} />
      ))}
    </div>
  )
}

export type { ResumeSection }
