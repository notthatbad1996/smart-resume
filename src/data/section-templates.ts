import type { ResumeSection } from "@/types/resume"

const id = () => crypto.randomUUID()

export interface SectionTemplate {
  id: string
  label: string
  description: string
  emoji: string
  build: () => ResumeSection
}

export const SECTION_TEMPLATES: SectionTemplate[] = [
  {
    id: "experience-tech-2y",
    label: "中级技术岗 · 2年",
    description: "1 段技术经历 + 3 个量化要点",
    emoji: "💼",
    build: () => ({
      id: id(),
      kind: "experience",
      title: "工作经历",
      items: [
        {
          id: id(),
          company: "示例公司",
          role: "前端工程师",
          startDate: "2023-07",
          endDate: "至今",
          bullets: [
            "主导核心业务前端架构升级, 接入微前端方案, 首屏加载从 3.5s 降至 1.5s",
            "沉淀 20+ 通用组件至团队组件库, 推动 3 个业务线接入, 重复代码减少 35%",
            "作为 React Native 桥接核心开发者, 封装 8 个 Native 模块, 业务方接入成本降低 60%",
          ],
        },
      ],
    }),
  },
  {
    id: "experience-senior",
    label: "资深岗 · 5年+",
    description: "1 段经历 + 4 个带量化数据要点",
    emoji: "🏆",
    build: () => ({
      id: id(),
      kind: "experience",
      title: "工作经历",
      items: [
        {
          id: id(),
          company: "示例大厂",
          role: "高级工程师",
          startDate: "2020-08",
          endDate: "至今",
          bullets: [
            "作为核心业务 Owner, 保障日活 100w+ 系统稳定性, 半年内 0 次 P0 故障",
            "主导架构从单体到微服务拆分, 团队迭代效率提升 50%, 部署频率从周级提升至日级",
            "设计并落地跨端方案, 覆盖 3 端业务, 节省 200+ 人日开发成本",
            "带 3 人小组, 团队连续 3 季度绩效 A 占比超 50%",
          ],
        },
      ],
    }),
  },
  {
    id: "project-typical",
    label: "典型项目模板",
    description: "项目 + 3 个亮点",
    emoji: "🚀",
    build: () => ({
      id: id(),
      kind: "project",
      title: "项目经历",
      items: [
        {
          id: id(),
          name: "示例项目 · 用户增长平台",
          role: "技术负责人",
          description: "面向运营的用户增长活动平台, 解决活动重复开发问题",
          bullets: [
            "设计拖拽式搭建器, 集成 20+ 组件类型, 落地 30+ 场活动",
            "平均搭建周期从 3 天缩短至 4 小时, 团队产能提升 18 倍",
            "活动上线后, 平台 DAU 增长 35%, GMV 增长 22%",
          ],
          link: "",
        },
      ],
    }),
  },
  {
    id: "education-std",
    label: "标准教育模板",
    description: "学校 + 专业 + 学位 + 亮点",
    emoji: "🎓",
    build: () => ({
      id: id(),
      kind: "education",
      title: "教育背景",
      items: [
        {
          id: id(),
          school: "示例大学",
          major: "计算机科学与技术",
          degree: "本科",
          startDate: "2017-09",
          endDate: "2021-06",
          highlights: [
            "GPA 3.7/4.0, 学院前 10%",
            "校 ACM 队成员, 区域赛银奖",
            "国家级大学生创新创业项目",
          ],
        },
      ],
    }),
  },
  {
    id: "skill-stack",
    label: "技术栈分类",
    description: "4 类技能, 每类 4-5 项",
    emoji: "🛠️",
    build: () => ({
      id: id(),
      kind: "skill",
      title: "技能",
      items: [
        { id: id(), category: "编程语言", items: ["JavaScript", "TypeScript", "Python", "Go"] },
        { id: id(), category: "前端框架", items: ["React", "Vue", "Next.js", "Vite"] },
        { id: id(), category: "后端/数据库", items: ["Node.js", "MySQL", "Redis", "MongoDB"] },
        { id: id(), category: "工程化", items: ["Docker", "Git", "Linux", "CI/CD"] },
      ],
    }),
  },
  {
    id: "skill-pm",
    label: "产品/设计技能",
    description: "工具 + 能力",
    emoji: "🎨",
    build: () => ({
      id: id(),
      kind: "skill",
      title: "技能",
      items: [
        { id: id(), category: "设计工具", items: ["Figma", "Sketch", "Photoshop", "Principle"] },
        { id: id(), category: "数据分析", items: ["SQL", "Python", "Excel", "Tableau"] },
        { id: id(), category: "方法论", items: ["用户体验", "增长黑客", "A/B 测试", "用户访谈"] },
      ],
    }),
  },
  {
    id: "custom-intro",
    label: "自我介绍",
    description: "一段自由文本",
    emoji: "📝",
    build: () => ({
      id: id(),
      kind: "custom",
      title: "自我介绍",
      items: [
        {
          id: id(),
          content:
            "我是一名热爱技术的产品工程师, 5 年互联网产品研发经验, 专注于通过技术手段解决业务问题。期待在 [目标公司] 与优秀的人一起做有挑战的事。",
        },
      ],
    }),
  },
  {
    id: "custom-awards",
    label: "荣誉奖项",
    description: "列出获得的奖项",
    emoji: "🏅",
    build: () => ({
      id: id(),
      kind: "custom",
      title: "荣誉奖项",
      items: [
        {
          id: id(),
          content:
            "• 2023 年公司年度优秀员工 (Top 5%)\n• 2022 年 ACM 区域赛银奖\n• 2021 年国家奖学金 (前 1%)\n• 2020 年全国大学生数学建模竞赛一等奖",
        },
      ],
    }),
  },
]

/**
 * 根据板块类型返回可用的模板
 */
export function getTemplatesForKind(kind: ResumeSection["kind"]): SectionTemplate[] {
  if (kind === "education") {
    return SECTION_TEMPLATES.filter((t) => t.id === "education-std")
  }
  if (kind === "project") {
    return SECTION_TEMPLATES.filter((t) => t.id === "project-typical")
  }
  if (kind === "experience") {
    return SECTION_TEMPLATES.filter((t) => t.id.startsWith("experience"))
  }
  if (kind === "skill") {
    return SECTION_TEMPLATES.filter((t) => t.id.startsWith("skill"))
  }
  if (kind === "custom") {
    return SECTION_TEMPLATES.filter((t) => t.id.startsWith("custom"))
  }
  return []
}
