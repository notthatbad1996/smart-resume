import { describe, it, expect } from "vitest"
import { validateImportedResume } from "./import-export"

describe("validateImportedResume", () => {
  it("rejects non-object", () => {
    expect(validateImportedResume(null)).toBe(false)
    expect(validateImportedResume("string")).toBe(false)
  })

  it("rejects missing fields", () => {
    expect(validateImportedResume({})).toBe(false)
  })

  it("accepts valid resume", () => {
    const data = {
      id: "1",
      name: "Test",
      sections: [
        {
          kind: "basic",
          title: "X",
          fields: { name: "A", title: "B", email: "a@b.com", phone: "1", links: [] },
        },
      ],
      meta: { templateId: "classic", createdAt: "2026-01-01", updatedAt: "2026-01-01" },
    }
    expect(validateImportedResume(data)).toBe(true)
  })
})