import type { Resume, ResumeSection } from "@/types/resume"
import * as db from "@/db"

/** 旧版 custom section: content → items */
function migrateCustomSection(section: Record<string, unknown>): ResumeSection | null {
  if (section.kind === "custom" && "content" in section && !("items" in section)) {
    return {
      id: crypto.randomUUID(),
      kind: "custom",
      title: section.title as string,
      items: (section.content as string)?.trim()
        ? [{ id: crypto.randomUUID(), content: section.content as string }]
        : [],
    } as ResumeSection
  }
  return null
}

export function migrateResume(resume: Resume): Resume {
  let changed = false
  const sections = resume.sections.map((s) => {
    // 1) 旧版 custom 迁移
    const customMigrated = migrateCustomSection(s as unknown as Record<string, unknown>)
    // 2) 确保板块有稳定 id
    const sec = customMigrated ?? s
    if (!("id" in sec) || !sec.id) {
      changed = true
      return { ...sec, id: crypto.randomUUID() } as ResumeSection
    }
    if (customMigrated) changed = true
    return sec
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
