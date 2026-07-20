import type { Resume, ResumeSection } from "@/types/resume"
import { modernTheme } from "./themes"
import { SectionView } from "./shared-views"

export function ModernTemplate({ resume }: { resume: Resume }) {
  const basic = resume.sections.find((s) => s.kind === "basic")
  const sidebarSkills = resume.sections.filter((s) => s.kind === "skill")
  const mainSections = resume.sections.filter((s) => s.kind !== "basic" && s.kind !== "skill")

  return (
    <div className="flex max-w-[210mm] mx-auto min-h-[297mm] bg-white font-sans">
      {/* 侧边栏 (深色) */}
      <aside className="w-[30%] bg-slate-900 p-5 text-white space-y-5 shrink-0">
        {basic?.kind === "basic" && (
          <div>
            {basic.fields.name && (
              <h1 className="text-xl font-bold text-white mb-1">{basic.fields.name}</h1>
            )}
            {basic.fields.title && (
              <p className="text-sm text-indigo-300 mb-3">{basic.fields.title}</p>
            )}
            <div className="text-xs text-indigo-200 space-y-1">
              {basic.fields.email && <p>{basic.fields.email}</p>}
              {basic.fields.phone && <p>{basic.fields.phone}</p>}
              {basic.fields.location && <p>{basic.fields.location}</p>}
            </div>
            {basic.fields.summary && (
              <p className="text-xs text-indigo-200 leading-relaxed mt-3">
                {basic.fields.summary}
              </p>
            )}
          </div>
        )}

        {sidebarSkills.map((s, i) => (
          <div key={`sidebar-${i}`}>
            <h2 className="text-xs font-bold uppercase tracking-wider text-indigo-400 mb-2">
              {s.title}
            </h2>
            {s.kind === "skill" && (
              <div className="space-y-2">
                {s.items.map((skill) => (
                  <div key={skill.id} className="text-xs">
                    <p className="font-semibold text-white">{skill.category}</p>
                    <p className="text-indigo-300">{skill.items.join(", ")}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}

        {basic?.kind === "basic" && basic.fields.links.length > 0 && (
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-indigo-400 mb-2">链接</h2>
            <div className="space-y-1 text-xs">
              {basic.fields.links.map((link, i) => (
                <p key={i} className="text-indigo-300 break-all">{link.label}: {link.url}</p>
              ))}
            </div>
          </div>
        )}
      </aside>

      {/* 主区 */}
      <main className="w-[70%] p-6 space-y-6">
        {mainSections.map((s, i) => (
          <SectionView key={`${s.kind}-${i}`} section={s} theme={modernTheme} />
        ))}
      </main>
    </div>
  )
}

export type { ResumeSection }
