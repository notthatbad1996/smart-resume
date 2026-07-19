import Dexie, { type Table } from "dexie"
import type { Resume } from "@/types/resume"

export class ResumeDB extends Dexie {
  resumes!: Table<Resume, string>
  settings!: Table<{ key: string; value: unknown }, string>

  constructor() {
    super("SmartResumeDB")
    this.version(2).stores({
      resumes: "id, name, meta.updatedAt",
      settings: "key",
    })
  }
}

const db = new ResumeDB()

export async function getResumes(): Promise<Resume[]> {
  return db.resumes.orderBy("meta.updatedAt").reverse().toArray()
}

export async function getResume(id: string): Promise<Resume | undefined> {
  return db.resumes.get(id)
}

export async function putResume(resume: Resume): Promise<void> {
  await db.resumes.put(resume)
}

export async function deleteResume(id: string): Promise<void> {
  await db.resumes.delete(id)
}

export async function putSetting<T>(key: string, value: T): Promise<void> {
  await db.settings.put({ key, value })
}

export async function getSetting<T>(key: string): Promise<T | undefined> {
  const row = await db.settings.get(key)
  return row?.value as T | undefined
}

export type ResumeDBType = typeof db