import { describe, it, expect } from "vitest"
import { ResumeSchema, BasicInfoSchema } from "./resume"

describe("ResumeSchema", () => {
  it("rejects empty name", () => {
    const result = ResumeSchema.safeParse({
      id: "1",
      name: "",
      sections: [],
      meta: { templateId: "classic", createdAt: "", updatedAt: "" },
    })
    expect(result.success).toBe(false)
  })

  it("rejects missing sections", () => {
    const result = ResumeSchema.safeParse({
      id: "1",
      name: "Test",
      sections: [],
      meta: { templateId: "classic", createdAt: "", updatedAt: "" },
    })
    expect(result.success).toBe(false)
  })

  it("parses valid resume", () => {
    const data = {
      id: "1",
      name: "My Resume",
      sections: [
        {
          kind: "basic" as const,
          title: "基本信息",
          fields: {
            name: "张三",
            title: "前端开发",
            email: "a@b.com",
            phone: "13800000000",
            links: [],
          },
        },
      ],
      meta: { templateId: "classic", createdAt: "2026-01-01", updatedAt: "2026-01-01" },
    }
    expect(ResumeSchema.safeParse(data).success).toBe(true)
  })

  it("rejects invalid email", () => {
    const result = BasicInfoSchema.safeParse({
      name: "1",
      title: "1",
      email: "bad",
      phone: "1",
      links: [],
    })
    expect(result.success).toBe(false)
  })
})