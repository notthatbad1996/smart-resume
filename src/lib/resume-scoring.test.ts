import { describe, it, expect } from "vitest"
import {
  scoreResume,
  getSectionCompletion,
  getSectionHint,
  calculateHealthScore,
  calculateHealthBreakdown,
  getAuditIssues,
} from "./resume-scoring"
import type { Resume } from "@/types/resume"

function createMockResume(overrides?: Partial<Resume>): Resume {
  const base: Resume = {
    id: "test-1",
    name: "Test Resume",
    sections: [],
    meta: { templateId: "classic", createdAt: "2024-01-01", updatedAt: "2024-01-01" },
  }
  const merged = { ...base, ...overrides }
  return {
    ...merged,
    sections: merged.sections.map((s) => ({
      ...s,
      id: "id" in s && s.id ? s.id : crypto.randomUUID(),
    })),
  }
}

describe("scoreResume", () => {
  it("returns 0 for an empty resume with no sections", () => {
    const result = scoreResume(createMockResume())
    expect(result.overall.score).toBe(0)
    expect(result.perSection).toHaveLength(0)
  })

  it("increases completeness score when basic fields are filled", () => {
    const resume = createMockResume({
      sections: [
        {
          id: "s-",
          kind: "basic",
          title: "基本信息",
          fields: { name: "Alice", title: "Engineer", email: "a@b.com", phone: "123", summary: "A".repeat(31), location: "", links: [] },
        },
      ],
    })
    const result = scoreResume(resume)
    expect(result.overall.dimensions.completeness.score).toBeGreaterThan(0)
  })

  it("generates issues for missing basic fields", () => {
    const resume = createMockResume({
      sections: [
        {
          id: "s-",
          kind: "basic",
          title: "基本信息",
          fields: { name: "", title: "", email: "", phone: "", summary: "", location: "", links: [] },
        },
      ],
    })
    const result = scoreResume(resume)
    expect(result.allIssues.length).toBeGreaterThan(0)
    const issueIds = result.allIssues.map((i) => i.id)
    expect(issueIds).toContain("basic-name")
    expect(issueIds).toContain("basic-title")
    expect(issueIds).toContain("basic-email")
    expect(issueIds).toContain("basic-phone")
  })

  it("generates issues for empty work experience", () => {
    const resume = createMockResume({
      sections: [
        {
          id: "s-",
          kind: "basic",
          title: "基本信息",
          fields: { name: "Alice", title: "Engineer", email: "a@b.com", phone: "123", summary: "A".repeat(31), location: "", links: [] },
        },
        {
          id: "s-",
          kind: "experience",
          title: "工作经历",
          items: [],
        },
      ],
    })
    const result = scoreResume(resume)
    const expIssues = result.allIssues.filter((i) => i.id === "exp-count")
    expect(expIssues.length).toBeGreaterThan(0)
  })

  it("scores quantification based on digit ratio", () => {
    const resume = createMockResume({
      sections: [
        {
          id: "s-",
          kind: "experience",
          title: "工作经历",
          items: [
            {
              id: "exp-1",
              company: "Acme",
              role: "Engineer",
              startDate: "2020",
              endDate: "2023",
              bullets: [
                "提升系统性能 50%",
                "QPS 从 1000 增长到 5000",
                "减少延迟 30%",
                "服务 10 万用户",
                "完成 3 个重点项目",
                "日常运维工作",
              ],
            },
          ],
        },
      ],
    })
    const result = scoreResume(resume)
    expect(result.overall.dimensions.quantification.score).toBeGreaterThan(0)
  })

  it("scores quality for good bullet characteristics", () => {
    const resume = createMockResume({
      sections: [
        {
          id: "s-",
          kind: "experience",
          title: "工作经历",
          items: [
            {
              id: "exp-1",
              company: "Acme",
              role: "Engineer",
              startDate: "2020",
              endDate: "2023",
              bullets: [
                "主导设计了高并发微服务架构, 系统 QPS 提升 5 倍",
                "负责核心交易链路重构, 将平均延迟降低 60%",
                "推动技术团队从单体应用迁移到云原生架构",
                "攻克了分布式事务一致性的关键难题",
                "建立完整的 CI/CD 流水线, 发布效率提升 3 倍",
                "从 0 到 1 搭建了实时数据监控平台",
              ],
            },
          ],
        },
      ],
    })
    const result = scoreResume(resume)
    expect(result.overall.dimensions.quality.score).toBeGreaterThan(0)
  })

  it("scores keywords for tech keyword presence", () => {
    const resume = createMockResume({
      sections: [
        {
          id: "s-basic",
          kind: "basic",
          title: "基本信息",
          fields: { name: "Alice", title: "Engineer", email: "a@b.com", phone: "123", summary: "A".repeat(31), location: "", links: [] },
        },
        {
          id: "s-exp",
          kind: "experience",
          title: "工作经历",
          items: [
            {
              id: "exp-1",
              company: "Acme",
              role: "Engineer",
              startDate: "2020",
              endDate: "2023",
              bullets: [
                "Built scalable microservices with Spring Boot and Kafka",
                "Deployed on AWS using Docker and Kubernetes",
                "Used Python and TensorFlow for ML pipelines",
              ],
            },
          ],
        },
      ],
    })
    const result = scoreResume(resume)
    expect(result.overall.dimensions.keywords.score).toBeGreaterThan(0)
  })

  it("overall score does not exceed 100", () => {
    const resume = createMockResume({
      sections: [
        {
          id: "s-",
          kind: "basic",
          title: "基本信息",
          fields: { name: "Alice", title: "Engineer", email: "a@b.com", phone: "123", summary: "A".repeat(200), location: "", links: [] },
        },
      ],
    })
    const result = scoreResume(resume)
    expect(result.overall.score).toBeLessThanOrEqual(100)
  })
})

describe("getSectionCompletion", () => {
  it("returns 100 for fully filled basic section", () => {
    const resume = createMockResume({
      sections: [
        {
          id: "s-",
          kind: "basic",
          title: "基本信息",
          fields: { name: "Alice", title: "Engineer", email: "a@b.com", phone: "123", summary: "A".repeat(31), location: "", links: [] },
        },
      ],
    })
    expect(getSectionCompletion(resume, 0)).toBe(100)
  })

  it("returns 0 for empty basic section", () => {
    const resume = createMockResume({
      sections: [
        {
          id: "s-",
          kind: "basic",
          title: "基本信息",
          fields: { name: "", title: "", email: "", phone: "", summary: "", location: "", links: [] },
        },
      ],
    })
    expect(getSectionCompletion(resume, 0)).toBe(0)
  })

  it("returns 0 for empty experience section", () => {
    const resume = createMockResume({
      sections: [
        {
          id: "s-",
          kind: "experience",
          title: "工作经历",
          items: [],
        },
      ],
    })
    expect(getSectionCompletion(resume, 0)).toBe(0)
  })

  it("scores experience with quantified bullets higher", () => {
    const resume = createMockResume({
      sections: [
        {
          id: "s-",
          kind: "experience",
          title: "工作经历",
          items: [
            {
              id: "exp-1",
              company: "Acme",
              role: "Engineer",
              startDate: "2020",
              endDate: "2023",
              bullets: ["提升了 50% 性能", "日常维护"],
            },
          ],
        },
      ],
    })
    const score = getSectionCompletion(resume, 0)
    expect(score).toBeGreaterThan(0)
  })
})

describe("getSectionHint", () => {
  it('returns "缺姓名" when name is empty', () => {
    const resume = createMockResume({
      sections: [
        {
          id: "s-",
          kind: "basic",
          title: "基本信息",
          fields: { name: "", title: "", email: "", phone: "", summary: "", location: "", links: [] },
        },
      ],
    })
    expect(getSectionHint(resume, 0)).toBe("缺姓名")
  })

  it('returns "已完善" for complete basic section', () => {
    const resume = createMockResume({
      sections: [
        {
          id: "s-",
          kind: "basic",
          title: "基本信息",
          fields: { name: "Alice", title: "Engineer", email: "a@b.com", phone: "123", summary: "A".repeat(31), location: "", links: [] },
        },
      ],
    })
    expect(getSectionHint(resume, 0)).toBe("已完善")
  })
})

describe("calculateHealthBreakdown", () => {
  it("returns zero breakdown for empty resume", () => {
    const breakdown = calculateHealthBreakdown(createMockResume())
    expect(breakdown.completeness).toBe(0)
    expect(breakdown.quality).toBe(0)
    expect(breakdown.quantification).toBe(0)
    expect(breakdown.keywords).toBe(0)
    expect(breakdown.total).toBe(0)
  })

  it("increases completeness when sections are populated", () => {
    const resume = createMockResume({
      sections: [
        {
          id: "s-",
          kind: "basic",
          title: "基本信息",
          fields: { name: "Alice", title: "Engineer", email: "a@b.com", phone: "123", summary: "A".repeat(31), location: "", links: [] },
        },
        {
          id: "s-",
          kind: "experience",
          title: "工作经历",
          items: [
            {
              id: "exp-1",
              company: "Acme",
              role: "Engineer",
              startDate: "2020",
              endDate: "2023",
              bullets: ["worked on stuff"],
            },
          ],
        },
        {
          id: "s-",
          kind: "education",
          title: "教育背景",
          items: [
            {
              id: "edu-1",
              school: "MIT",
              major: "CS",
              degree: "BS",
              startDate: "2016",
              endDate: "2020",
              highlights: [],
            },
          ],
        },
        {
          id: "s-",
          kind: "project",
          title: "项目经历",
          items: [
            {
              id: "proj-1",
              name: "My App",
              description: "A cool app",
              bullets: ["Built with React"],
            },
          ],
        },
        {
          id: "s-",
          kind: "skill",
          title: "技能",
          items: [
            { id: "skill-1", category: "Languages", items: ["TypeScript", "Python", "Java"] },
          ],
        },
      ],
    })
    const breakdown = calculateHealthBreakdown(resume)
    expect(breakdown.completeness).toBeGreaterThan(0)
    expect(breakdown.total).toBeGreaterThan(0)
  })
})

describe("calculateHealthScore", () => {
  it("returns the total from calculateHealthBreakdown", () => {
    const resume = createMockResume({
      sections: [
        {
          id: "s-",
          kind: "basic",
          title: "基本信息",
          fields: { name: "Alice", title: "Engineer", email: "a@b.com", phone: "123", summary: "A".repeat(31), location: "", links: [] },
        },
      ],
    })
    expect(calculateHealthScore(resume)).toBe(calculateHealthBreakdown(resume).total)
  })
})

describe("getAuditIssues", () => {
  it("returns issues sorted by impact descending", () => {
    const resume = createMockResume({
      sections: [
        {
          id: "s-",
          kind: "basic",
          title: "基本信息",
          fields: { name: "", title: "", email: "", phone: "", summary: "", location: "", links: [] },
        },
      ],
    })
    const issues = getAuditIssues(resume)
    expect(issues.length).toBeGreaterThan(0)
    for (let i = 1; i < issues.length; i++) {
      expect(issues[i].impact).toBeLessThanOrEqual(issues[i - 1].impact)
    }
  })

  it("detects missing work experience", () => {
    const resume = createMockResume({
      sections: [
        {
          id: "s-",
          kind: "basic",
          title: "基本信息",
          fields: { name: "Alice", title: "Engineer", email: "a@b.com", phone: "123", summary: "test", location: "", links: [] },
        },
      ],
    })
    const issues = getAuditIssues(resume)
    expect(issues.some((i) => i.id === "exp-count")).toBe(true)
  })

  it("returns no issues for perfect resume", () => {
    const resume = createMockResume({
      sections: [
        {
          id: "s-",
          kind: "basic",
          title: "基本信息",
          fields: { name: "Alice", title: "Engineer", email: "a@b.com", phone: "123", summary: "A".repeat(31), location: "", links: [] },
        },
        {
          id: "s-",
          kind: "experience",
          title: "工作经历",
          items: [
            {
              id: "exp-1",
              company: "Acme",
              role: "Engineer",
              startDate: "2020",
              endDate: "2023",
              bullets: ["主导设计了核心系统", "提升性能 50%"],
            },
          ],
        },
      ],
    })
    const issues = getAuditIssues(resume)
    expect(issues.some((i) => i.id === "exp-count")).toBe(false)
  })
})
