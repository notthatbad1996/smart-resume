import type {
  Resume,
  Education,
  Experience,
  Project,
  Skill,
  ResumeSection,
} from "@/types/resume"

type CustomSection = Extract<ResumeSection, { kind: "custom" }>

export function MinimalTemplate({ resume }: { resume: Resume }) {
  const basic = resume.sections.find((s) => s.kind === "basic")
  // 按数组顺序渲染所有非 basic 板块
  const otherSections = resume.sections.filter((s) => s.kind !== "basic")

  return (
    <div className="max-w-[210mm] mx-auto bg-white p-12 font-serif text-sm leading-relaxed min-h-[297mm] text-gray-900">
      {basic?.kind === "basic" && (
        <div className="mb-8">
          <h1 className="text-3xl font-light tracking-tight text-gray-900">
            {basic.fields.name}
          </h1>
          <p className="text-base text-gray-500 mt-1 italic">
            {basic.fields.title}
          </p>
          <p className="text-xs text-gray-400 mt-2">
            {basic.fields.email} · {basic.fields.phone}
            {basic.fields.location ? ` · ${basic.fields.location}` : ""}
          </p>
          {basic.fields.links.length > 0 && (
            <p className="text-xs text-gray-400 mt-1">
              {basic.fields.links.map((l, i) => (
                <span key={i}>
                  {i > 0 && " · "}
                  {l.label} {l.url}
                </span>
              ))}
            </p>
          )}
          {basic.fields.summary && (
            <p className="text-xs mt-4 text-gray-600 leading-relaxed">
              {basic.fields.summary}
            </p>
          )}
        </div>
      )}

      {otherSections.map((s, i) => (
        <SectionView key={`${s.kind}-${i}`} section={s} />
      ))}
    </div>
  )
}

function SectionView({ section }: { section: ResumeSection }) {
  switch (section.kind) {
    case "basic":
      return null
    case "experience":
      return <ExperienceView section={section} />
    case "education":
      return <EducationView section={section} />
    case "project":
      return <ProjectView section={section} />
    case "skill":
      return <SkillView section={section} />
    case "custom":
      return <CustomView section={section} />
  }
}

function SectionHeader({ title }: { title: string }) {
  return (
    <h2 className="text-sm font-bold mb-3 pb-1.5 text-gray-800 tracking-tight border-b border-gray-200">
      {title}
    </h2>
  )
}

function ExperienceView({ section }: { section: { kind: "experience"; title: string; items: Experience[] } }) {
  return (
    <div className="mb-6">
      <SectionHeader title={section.title} />
      {section.items.map((item) => (
        <div key={item.id} className="mb-4 pl-4 border-l border-gray-200">
          <div className="flex justify-between items-baseline">
            <span className="font-semibold text-gray-900">{item.company}</span>
            <span className="text-xs text-gray-400">
              {item.startDate} — {item.endDate || "至今"}
            </span>
          </div>
          <p className="text-xs text-gray-500 mb-1">{item.role}</p>
          {item.bullets.length > 0 && (
            <ul className="text-xs space-y-1 text-gray-700 list-none">
              {item.bullets.map((b, i) => (
                <li key={i} className="flex gap-1.5">
                  <span className="text-gray-400 select-none">•</span>
                  <span>{b}</span>
                </li>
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
    <div className="mb-6">
      <SectionHeader title={section.title} />
      {section.items.map((item) => (
        <div key={item.id} className="mb-2 pl-4 border-l border-gray-200">
          <div className="flex justify-between">
            <span className="font-semibold text-gray-900">{item.school}</span>
            <span className="text-xs text-gray-400">
              {item.startDate} — {item.endDate}
            </span>
          </div>
          <p className="text-xs text-gray-500">
            {item.degree} · {item.major}
          </p>
          {item.highlights.length > 0 && (
            <ul className="text-xs mt-1 list-none text-gray-700 space-y-0.5">
              {item.highlights.map((h, i) => (
                <li key={i} className="flex gap-1.5">
                  <span className="text-gray-400 select-none">•</span>
                  <span>{h}</span>
                </li>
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
    <div className="mb-6">
      <SectionHeader title={section.title} />
      {section.items.map((item) => (
        <div key={item.id} className="mb-3 pl-4 border-l border-gray-200">
          <span className="font-semibold text-gray-900">{item.name}</span>
          {item.role && (
            <span className="text-xs text-gray-500 ml-2">· {item.role}</span>
          )}
          {item.description && (
            <p className="text-xs text-gray-600 mt-1">{item.description}</p>
          )}
          {item.bullets.length > 0 && (
            <ul className="text-xs space-y-1 text-gray-700 list-none mt-1">
              {item.bullets.map((b, i) => (
                <li key={i} className="flex gap-1.5">
                  <span className="text-gray-400 select-none">•</span>
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          )}
          {item.link && (
            <p className="text-[10px] text-gray-400 mt-1 font-mono break-all">
              {item.link}
            </p>
          )}
        </div>
      ))}
    </div>
  )
}

function SkillView({ section }: { section: { kind: "skill"; title: string; items: Skill[] } }) {
  return (
    <div className="mb-6">
      <SectionHeader title={section.title} />
      <div className="space-y-1">
        {section.items.map((skill) => (
          <p key={skill.id} className="text-xs text-gray-700">
            <span className="font-semibold text-gray-900">{skill.category}:</span>{" "}
            {skill.items.join(", ")}
          </p>
        ))}
      </div>
    </div>
  )
}

function CustomView({ section }: { section: CustomSection }) {
  return (
    <div className="mb-6">
      <SectionHeader title={section.title} />
      {section.items.map((item) => (
        <div key={item.id} className="text-xs text-gray-700 whitespace-pre-wrap leading-relaxed mb-3 last:mb-0">
          {item.content}
        </div>
      ))}
    </div>
  )
}
