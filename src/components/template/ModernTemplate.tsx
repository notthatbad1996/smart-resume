import type {
  Resume,
  Education,
  Experience,
  Project,
  ResumeSection,
} from "@/types/resume"

type CustomSection = Extract<ResumeSection, { kind: "custom" }>

export function ModernTemplate({ resume }: { resume: Resume }) {
  const basic = resume.sections.find((s) => s.kind === "basic")
  // 侧边栏板块 (静态展示在深色侧栏)
  const sidebarSkills = resume.sections.filter((s) => s.kind === "skill")
  // 主区板块 (按数组顺序)
  const mainSections = resume.sections.filter(
    (s) => s.kind !== "basic" && s.kind !== "skill",
  )

  return (
    <div className="max-w-[210mm] mx-auto bg-white flex font-sans text-sm leading-relaxed min-h-[297mm] text-gray-900">
      {/* === 侧边栏 === */}
      <aside className="w-[30%] bg-indigo-950 text-indigo-100 p-6 space-y-6">
        {basic?.kind === "basic" && (
          <div>
            <h1 className="text-xl font-bold text-white">{basic.fields.name}</h1>
            <p className="text-indigo-300 mt-1">{basic.fields.title}</p>
            <div className="mt-4 space-y-1 text-xs text-indigo-300">
              <p>{basic.fields.email}</p>
              <p>{basic.fields.phone}</p>
              {basic.fields.location && <p>{basic.fields.location}</p>}
            </div>
          </div>
        )}
        {basic?.kind === "basic" && basic.fields.summary && (
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-indigo-400 mb-2">
              简介
            </h2>
            <p className="text-xs text-indigo-200 leading-relaxed">
              {basic.fields.summary}
            </p>
          </div>
        )}
        {sidebarSkills.map((s, i) => (
          <div key={`sidebar-${i}`}>
            <h2 className="text-xs font-bold uppercase tracking-wider text-indigo-400 mb-2">
              {s.title}
            </h2>
            <div className="space-y-2">
              {s.kind === "skill" &&
                s.items.map((skill) => (
                  <div key={skill.id} className="text-xs">
                    <p className="font-semibold text-white">{skill.category}</p>
                    <p className="text-indigo-300">{skill.items.join(", ")}</p>
                  </div>
                ))}
            </div>
          </div>
        ))}
        {basic?.kind === "basic" && basic.fields.links.length > 0 && (
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-indigo-400 mb-2">
              链接
            </h2>
            <div className="space-y-1 text-xs">
              {basic.fields.links.map((link, i) => (
                <p key={i} className="text-indigo-300 break-all">
                  {link.label}: {link.url}
                </p>
              ))}
            </div>
          </div>
        )}
      </aside>

      {/* === 主区: 按数组顺序渲染所有非 basic / skill 板块 === */}
      <main className="w-[70%] p-6 space-y-6">
        {mainSections.map((s, i) => (
          <SectionView key={`${s.kind}-${i}`} section={s} />
        ))}
      </main>
    </div>
  )
}

function SectionView({ section }: { section: ResumeSection }) {
  switch (section.kind) {
    case "basic":
    case "skill":
      return null
    case "experience":
      return <ExperienceView section={section} />
    case "education":
      return <EducationView section={section} />
    case "project":
      return <ProjectView section={section} />
    case "custom":
      return <CustomView section={section} />
  }
}

function SectionHeader({ title }: { title: string }) {
  return (
    <h2 className="text-base font-bold text-slate-800 border-l-4 border-indigo-500 pl-2 mb-3">
      {title}
    </h2>
  )
}

function ExperienceView({ section }: { section: { kind: "experience"; title: string; items: Experience[] } }) {
  return (
    <div>
      <SectionHeader title={section.title} />
      {section.items.map((item) => (
        <div key={item.id} className="mb-4">
          <div className="flex justify-between items-baseline">
            <span className="font-semibold text-slate-800">{item.company}</span>
            <span className="text-xs text-slate-500">{item.role}</span>
          </div>
          <p className="text-xs text-slate-400 mb-1">
            {item.startDate} — {item.endDate || "至今"}
          </p>
          {item.bullets.length > 0 && (
            <ul className="list-disc list-inside text-xs space-y-0.5 text-slate-700">
              {item.bullets.map((b, i) => (
                <li key={i}>{b}</li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </div>
  )
}

function EducationView({ section }: { section: { kind: "education"; title: string; items: Education[] } }) {
  return (
    <div>
      <SectionHeader title={section.title} />
      {section.items.map((item) => (
        <div key={item.id} className="mb-2">
          <div className="flex justify-between">
            <span className="font-semibold text-slate-800">{item.school}</span>
            <span className="text-xs text-slate-500">
              {item.degree} · {item.major}
            </span>
          </div>
          <p className="text-xs text-slate-400">
            {item.startDate} — {item.endDate}
          </p>
          {item.highlights.length > 0 && (
            <ul className="list-disc list-inside text-xs mt-1 text-slate-700">
              {item.highlights.map((h, i) => (
                <li key={i}>{h}</li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </div>
  )
}

function ProjectView({ section }: { section: { kind: "project"; title: string; items: Project[] } }) {
  return (
    <div>
      <SectionHeader title={section.title} />
      {section.items.map((item) => (
        <div key={item.id} className="mb-3">
          <div className="flex justify-between">
            <span className="font-semibold text-slate-800">{item.name}</span>
            {item.role && <span className="text-xs text-slate-500">{item.role}</span>}
          </div>
          {item.description && (
            <p className="text-xs text-slate-700 mt-1">{item.description}</p>
          )}
          {item.bullets.length > 0 && (
            <ul className="list-disc list-inside text-xs mt-1 text-slate-700">
              {item.bullets.map((b, i) => (
                <li key={i}>{b}</li>
              ))}
            </ul>
          )}
          {item.link && (
            <p className="text-[10px] text-slate-500 mt-1 font-mono break-all">
              {item.link}
            </p>
          )}
        </div>
      ))}
    </div>
  )
}

function CustomView({ section }: { section: CustomSection }) {
  return (
    <div>
      <SectionHeader title={section.title} />
      {section.items.map((item) => (
        <div key={item.id} className="text-xs text-slate-700 whitespace-pre-wrap leading-relaxed mb-3 last:mb-0">
          {item.content}
        </div>
      ))}
    </div>
  )
}
