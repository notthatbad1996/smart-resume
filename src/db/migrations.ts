import type { Resume, ResumeSection } from "@/types/resume"
import * as db from "@/db"

function migrateSection(section: ResumeSection & { content?: string }): ResumeSection | null {
  if (section.kind === "custom" && "content" in section && !("items" in section)) {
    const old = section as ResumeSection & { content: string }
    return {
      kind: "custom",
      title: old.title,
      items: old.content?.trim()
        ? [{ id: crypto.randomUUID(), content: old.content }]
        : [],
    } as ResumeSection
  }
  return null
}

export function migrateResume(resume: Resume): Resume {
  let changed = false
  const sections = resume.sections.map((s) => {
    const migrated = migrateSection(s as ResumeSection & { content?: string })
    if (migrated) {
      changed = true
      return migrated
    }
    return s
  })
  if (changed) {
    return { ...resume, sections }
  }
  return resume
}

/** 迁移所有简历并回写（hydrate 时调用） */
export async function migrateAll(resumes: Resume[]): Promise<Resume[]> {
  const migrated = resumes.map(migrateResume)
  const needsWrite = migrated.some((r, i) => r !== resumes[i])
  if (needsWrite) {
    await Promise.all(migrated.map((r) => db.putResume(r)))
  }
  return migrated
}
