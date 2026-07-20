import type { Resume, ResumeSection } from "@/types/resume"

/** 各板块类型的空白初始值 */
export function createBlankSection(kind: ResumeSection["kind"]): ResumeSection {
  switch (kind) {
    case "basic":
      return {
        kind: "basic",
        title: "基本信息",
        fields: { name: "", title: "", email: "", phone: "", location: "", links: [], summary: "" },
      }
    case "education":
      return { kind: "education", title: "教育背景", items: [] }
    case "experience":
      return { kind: "experience", title: "工作经历", items: [] }
    case "project":
      return { kind: "project", title: "项目经历", items: [] }
    case "skill":
      return { kind: "skill", title: "技能", items: [] }
    case "custom":
      return { kind: "custom", title: "自定义模块", items: [] }
  }
}

/** 新建一份带默认板块的空白简历 */
export function createBlankResume(name = "新简历"): Resume {
  const now = new Date().toISOString()
  return {
    id: crypto.randomUUID(),
    name,
    sections: [
      createBlankSection("basic"),
      createBlankSection("experience"),
      createBlankSection("education"),
      createBlankSection("skill"),
    ],
    meta: { templateId: "classic", createdAt: now, updatedAt: now },
  }
}
