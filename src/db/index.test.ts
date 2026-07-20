import { describe, it, expect, beforeAll } from "vitest"
import { getResumes, putResume, deleteResume, putSetting, getSetting } from "./index"
import type { Resume } from "@/types/resume"

const makeResume = (id: string): Resume => ({
  id,
  name: `Resume ${id}`,
  sections: [
    {
      id: "s-basic",
      kind: "basic",
      title: "基本信息",
      fields: { name: "T", title: "Dev", email: "a@b.com", phone: "1", links: [] },
    },
  ],
  meta: { templateId: "classic", createdAt: "2026-01-01", updatedAt: "2026-01-01" },
})

beforeAll(async () => {
  await putSetting("test_key", "test_value")
})

describe("DB", () => {
  it("creates and reads a resume", async () => {
    const r = makeResume("test-1")
    await putResume(r)
    const resumes = await getResumes()
    expect(resumes.some((x) => x.id === "test-1")).toBe(true)
  })

  it("deletes a resume", async () => {
    const r = makeResume("test-del")
    await putResume(r)
    await deleteResume("test-del")
    const resumes = await getResumes()
    expect(resumes.some((x) => x.id === "test-del")).toBe(false)
  })

  it("reads/writes settings", async () => {
    const val = await getSetting<string>("test_key")
    expect(val).toBe("test_value")
  })
})