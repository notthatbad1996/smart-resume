import type { BasicInfo, Education, Experience, Project, ResumeSection, Skill } from "@/types/resume"

type CustomSection = Extract<ResumeSection, { kind: "custom" }>

/** 各模板的主题 class 映射 */
export interface TemplateTheme {
  sectionTitle: string
  itemCompany: string
  itemRole: string
  itemDate: string
  itemBulletList: string
  itemBulletItem: string
  itemDescription: string
  itemLink: string
  skillCategory: string
  skillItems: string
  customContent: string
  bulletStyle: "disc" | "none"
  bulletPrefix?: string
}

export function SectionHeader({ title, theme }: { title: string; theme: TemplateTheme }) {
  return <h2 className={theme.sectionTitle}>{title}</h2>
}

export function ExperienceView({
  section,
  theme,
}: {
  section: { kind: "experience"; title: string; items: Experience[] }
  theme: TemplateTheme
}) {
  return (
    <div className="mb-5">
      <SectionHeader title={section.title} theme={theme} />
      {section.items.map((item) => (
        <div key={item.id} className="mb-3">
          <div className="flex justify-between items-baseline">
            <span className={theme.itemCompany}>{item.company}</span>
            <span className={theme.itemRole}>{item.role}</span>
          </div>
          <p className={theme.itemDate}>
            {item.startDate} — {item.endDate || "至今"}
          </p>
          {item.bullets.length > 0 && (
            <BulletList bullets={item.bullets} theme={theme} />
          )}
        </div>
      ))}
    </div>
  )
}

export function EducationView({
  section,
  theme,
}: {
  section: { kind: "education"; title: string; items: Education[] }
  theme: TemplateTheme
}) {
  return (
    <div className="mb-5">
      <SectionHeader title={section.title} theme={theme} />
      {section.items.map((item) => (
        <div key={item.id} className="mb-2">
          <div className="flex justify-between">
            <span className={theme.itemCompany}>{item.school}</span>
            <span className={theme.itemRole}>
              {item.degree} · {item.major}
            </span>
          </div>
          <p className={theme.itemDate}>
            {item.startDate} — {item.endDate}
          </p>
          {item.highlights.length > 0 && (
            <BulletList bullets={item.highlights} theme={theme} />
          )}
        </div>
      ))}
    </div>
  )
}

export function ProjectView({
  section,
  theme,
}: {
  section: { kind: "project"; title: string; items: Project[] }
  theme: TemplateTheme
}) {
  return (
    <div className="mb-5">
      <SectionHeader title={section.title} theme={theme} />
      {section.items.map((item) => (
        <div key={item.id} className="mb-3">
          <div className="flex justify-between">
            <span className={theme.itemCompany}>{item.name}</span>
            {item.role && <span className={theme.itemRole}>{item.role}</span>}
          </div>
          {item.description && (
            <p className={theme.itemDescription}>{item.description}</p>
          )}
          {item.bullets.length > 0 && (
            <BulletList bullets={item.bullets} theme={theme} />
          )}
          {item.link && (
            <p className={theme.itemLink}>{item.link}</p>
          )}
        </div>
      ))}
    </div>
  )
}

export function SkillView({
  section,
  theme,
}: {
  section: { kind: "skill"; title: string; items: Skill[] }
  theme: TemplateTheme
}) {
  return (
    <div className="mb-5">
      <SectionHeader title={section.title} theme={theme} />
      <div className="space-y-1">
        {section.items.map((skill) => (
          <div key={skill.id} className="text-xs">
            <span className={theme.skillCategory}>{skill.category}:</span>{" "}
            <span className={theme.skillItems}>{skill.items.join(", ")}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export function CustomView({
  section,
  theme,
}: {
  section: CustomSection
  theme: TemplateTheme
}) {
  return (
    <div className="mb-5">
      <SectionHeader title={section.title} theme={theme} />
      {section.items.map((item) => (
        <div key={item.id} className={theme.customContent}>
          {item.content}
        </div>
      ))}
    </div>
  )
}

/** 根据 section.kind 分发到对应渲染器 */
export function BasicView({
  section,
  theme: _theme,
  fonts,
}: {
  section: { kind: "basic"; title: string; fields: BasicInfo }
  theme?: TemplateTheme
  fonts?: { name: number; title: number; body: number }
}) {
  return (
    <div>
      {section.fields.name && (
        <h1 className="font-bold mb-1" style={{ fontSize: fonts?.name ?? 20, lineHeight: 1.3 }}>
          {section.fields.name}
        </h1>
      )}
      {section.fields.title && (
        <p className="mb-3 opacity-80" style={{ fontSize: fonts?.title ?? 14 }}>
          {section.fields.title}
        </p>
      )}
      <div className="space-y-1 opacity-70" style={{ fontSize: fonts?.body ?? 12 }}>
        {section.fields.email && <p>{section.fields.email}</p>}
        {section.fields.phone && <p>{section.fields.phone}</p>}
        {section.fields.location && <p>{section.fields.location}</p>}
      </div>
      {section.fields.summary && (
        <p className="mt-3 leading-relaxed opacity-80" style={{ fontSize: fonts?.body ?? 12 }}>
          {section.fields.summary}
        </p>
      )}
      {section.fields.links.length > 0 && (
        <div className="mt-3 space-y-1 opacity-70" style={{ fontSize: fonts?.body ?? 12 }}>
          {section.fields.links.map((l, i) => (
            <p key={i}>{l.label}: {l.url}</p>
          ))}
        </div>
      )}
    </div>
  )
}

export function SectionView({ section, theme }: { section: ResumeSection; theme: TemplateTheme }) {
  switch (section.kind) {
    case "basic": return null
    case "experience": return <ExperienceView section={section} theme={theme} />
    case "education": return <EducationView section={section} theme={theme} />
    case "project": return <ProjectView section={section} theme={theme} />
    case "skill": return <SkillView section={section} theme={theme} />
    case "custom": return <CustomView section={section} theme={theme} />
  }
}

function BulletList({ bullets, theme }: { bullets: string[]; theme: TemplateTheme }) {
  const listClass = theme.bulletStyle === "none" ? "text-xs space-y-1 text-gray-700 list-none" : theme.itemBulletList
  return (
    <ul className={listClass}>
      {bullets.map((b, i) => (
        <li key={i} className={theme.bulletStyle === "none" ? "flex gap-1.5" : undefined}>
          {theme.bulletStyle === "none" && theme.bulletPrefix && (
            <span className="text-gray-400 select-none">{theme.bulletPrefix}</span>
          )}
          <span className={theme.bulletStyle === "disc" ? undefined : undefined}>{b}</span>
        </li>
      ))}
    </ul>
  )
}
