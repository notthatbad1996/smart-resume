import { describe, it, expect, beforeEach } from "vitest"
import { useAIAuditStore } from "./ai-audit-store"
import type { Resume } from "@/types/resume"

const testResume: Resume = {
  id: "r1",
  name: "测试",
  sections: [
    {
      id: "s-basic",
      kind: "basic",
      title: "基本信息",
      fields: {
        name: "张三",
        title: "",
        email: "",
        phone: "",
        location: "",
        links: [],
        summary: "",
      },
    },
    { id: "s-exp", kind: "experience", title: "工作经历", items: [] },
    { id: "s-edu", kind: "education", title: "教育背景", items: [] },
    { id: "s-skill", kind: "skill", title: "技能", items: [] },
  ],
  meta: { templateId: "classic", createdAt: "2024-01-01", updatedAt: "2024-01-01" },
}

describe("ai-audit-store runAudit", () => {
  beforeEach(() => {
    useAIAuditStore.getState().reset()
  })

  it("force 触发重置 dismissed, 用户能重新看到所有建议", () => {
    const store = useAIAuditStore

    // 第一次: 新简历
    store.getState().runAudit(testResume)
    const initialIssues = store.getState().issues
    expect(initialIssues.length).toBeGreaterThan(0)

    // 全部忽略
    initialIssues.forEach((iss) => store.getState().dismissIssue(iss.id))
    expect(store.getState().issues.length).toBe(0)
    expect(store.getState().dismissed.size).toBe(initialIssues.length)

    // 用户点击 "体检" 按钮 (force: true): 应该重置 dismissed, 重新看到所有建议
    store.getState().runAudit(testResume, { force: true })
    expect(store.getState().issues.length).toBe(initialIssues.length)
    expect(store.getState().dismissed.size).toBe(0)
  })

  it("非 force 自动跑保留 dismissed (跨编辑) ", () => {
    const store = useAIAuditStore

    store.getState().runAudit(testResume)
    const initialIssues = store.getState().issues
    expect(initialIssues.length).toBeGreaterThan(0)

    // 忽略前 2 条
    store.getState().dismissIssue(initialIssues[0].id)
    store.getState().dismissIssue(initialIssues[1].id)
    expect(store.getState().issues.length).toBe(initialIssues.length - 2)
    expect(store.getState().dismissed.size).toBe(2)

    // 自动跑 (无 force): 保留 dismissed
    store.getState().runAudit(testResume)
    expect(store.getState().issues.length).toBe(initialIssues.length - 2)
    expect(store.getState().dismissed.size).toBe(2)
  })

  it("切换到新简历时 dismissed 被重置", () => {
    const store = useAIAuditStore

    store.getState().runAudit(testResume)
    const initialIssues = store.getState().issues
    initialIssues.forEach((iss) => store.getState().dismissIssue(iss.id))

    // 切换到不同 id 的简历
    const otherResume = { ...testResume, id: "r2" }
    store.getState().runAudit(otherResume)

    // dismissed 应该被重置 (因为是新简历)
    expect(store.getState().dismissed.size).toBe(0)
    expect(store.getState().issues.length).toBeGreaterThan(0)
  })
})
