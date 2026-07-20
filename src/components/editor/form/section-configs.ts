import type { ItemListConfig } from "./item-list-editor"
import type { Experience, Project, Education, Skill } from "@/types/resume"

export const experienceConfig: ItemListConfig<Experience> = {
  kind: "experience",
  addLabel: "添加工作经历",
  itemTitle: (item) => ({
    title: item.company,
    subtitle: item.role,
    placeholder: "新工作经历",
  }),
  createItem: () => ({
    id: crypto.randomUUID(),
    company: "",
    role: "",
    startDate: "",
    endDate: "",
    bullets: [""],
  }),
  fields: [
    { type: "text", key: "company", label: "公司", placeholder: "阿里巴巴 / 字节跳动" },
    { type: "text", key: "role", label: "职位", placeholder: "前端工程师" },
    { type: "month", key: "startDate", label: "开始" },
    { type: "month", key: "endDate", label: "结束", allowPresent: true },
    { type: "bullets", key: "bullets", label: "工作要点", span: 2, useAI: true },
  ],
}

export const educationConfig: ItemListConfig<Education> = {
  kind: "education",
  addLabel: "添加教育经历",
  itemTitle: (item) => ({
    title: item.school,
    subtitle: item.major ? `${item.degree || ""} · ${item.major}`.trim() : item.degree,
    placeholder: "新教育经历",
  }),
  createItem: () => ({
    id: crypto.randomUUID(),
    school: "",
    major: "",
    degree: "",
    startDate: "",
    endDate: "",
    highlights: [],
  }),
  fields: [
    { type: "text", key: "school", label: "学校", placeholder: "清华大学" },
    { type: "text", key: "major", label: "专业", placeholder: "计算机科学与技术" },
    { type: "text", key: "degree", label: "学位", placeholder: "本科 / 硕士" },
    { type: "month", key: "startDate", label: "开始" },
    { type: "month", key: "endDate", label: "结束", allowPresent: true },
    { type: "bullets", key: "highlights", label: "亮点", span: 2 },
  ],
}

export const projectConfig: ItemListConfig<Project> = {
  kind: "project",
  addLabel: "添加项目",
  itemTitle: (item) => ({
    title: item.name,
    subtitle: item.role,
    placeholder: "新项目",
  }),
  createItem: () => ({
    id: crypto.randomUUID(),
    name: "",
    role: "",
    description: "",
    bullets: [""],
    link: "",
  }),
  fields: [
    { type: "text", key: "name", label: "项目名", placeholder: "电商小程序 / 数据中台" },
    { type: "text", key: "role", label: "担任角色", placeholder: "前端负责人 / 独立开发" },
    { type: "text", key: "link", label: "项目链接", placeholder: "https://github.com/...", span: 2 },
    { type: "textarea", key: "description", label: "项目描述", placeholder: "一句话说明项目目标和你的核心贡献", rows: 2, span: 2 },
    { type: "bullets", key: "bullets", label: "项目要点", span: 2, useAI: true },
  ],
}

export const skillConfig: ItemListConfig<Skill> = {
  kind: "skill",
  addLabel: "添加技能分类",
  itemTitle: (item) => ({
    title: item.category,
    subtitle: `${item.items.filter((s) => s.trim()).length} 项`,
    placeholder: "新技能分类",
  }),
  createItem: () => ({
    id: crypto.randomUUID(),
    category: "",
    items: [],
  }),
  fields: [
    { type: "text", key: "category", label: "分类", placeholder: "编程语言 / 框架 / 工具" },
    { type: "tags", key: "items", label: "技能项", placeholder: "输入技能后回车", span: 2 },
  ],
}
