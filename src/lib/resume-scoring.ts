import type { Resume, ResumeSection, Experience } from "@/types/resume"

export type Dimension = "completeness" | "quality" | "quantification" | "keywords"

export interface ScoredIssue {
  id: string
  sectionIndex: number
  type: "critical" | "improve" | "info"
  title: string
  description: string
  impact: number
  actionType: "ai-rewrite" | "ai-draft" | "ai-chat" | "scroll" | "manual"
  target?: { itemIndex?: number; bulletIndex?: number; field?: string }
}

export interface SectionScore {
  sectionIndex: number
  completion: number
  issues: ScoredIssue[]
}

export interface ScoredResume {
  perSection: SectionScore[]
  overall: {
    score: number
    dimensions: Record<Dimension, { score: number; maxScore: number }>
  }
  allIssues: ScoredIssue[]
}

export interface HealthBreakdown {
  completeness: number
  quality: number
  quantification: number
  keywords: number
  total: number
  weakest: keyof Omit<HealthBreakdown, "total" | "weakest">
}

interface ScoreCriterion {
  id: string
  dimension: Dimension
  maxScore: number
  test: (resume: Resume) => { score: number; issues: ScoredIssue[] }
}

// ─── Constants from health-score.tsx ───

export const TECH_KEYWORDS = [
  "React", "Vue", "Angular", "TypeScript", "JavaScript", "Node.js", "Python", "Java",
  "Go", "Rust", "Swift", "Kotlin", "C\\+\\+", "PHP", "Ruby",
  "MySQL", "Redis", "MongoDB", "PostgreSQL", "Elasticsearch", "Kafka", "RabbitMQ",
  "Docker", "Kubernetes", "AWS", "GCP", "Azure", "GraphQL", "gRPC", "WebSocket",
  "Spring", "Django", "Flask", "Express", "Next.js", "Nuxt", "Vite", "Webpack",
  "TensorFlow", "PyTorch", "Spark", "Flink", "Hadoop",
  "Figma", "Sketch", "Photoshop",
]

export const STRONG_VERBS = [
  "主导", "负责", "设计", "实现", "构建", "搭建", "开发", "推动", "完成", "优化",
  "提升", "增长", "降低", "减少", "重构", "迁移", "封装", "发布", "落地",
  "突破", "攻克", "解决", "建立", "从 0 到 1",
]

// ─── Constants from ai-audit-rules.ts ───

export const WEAK_VERBS = ["做了", "搞了", "弄了", "参与", "帮助", "支持", "配合"]

const NUM_REGEX = /(\d+(\.\d+)?%?)|(\d+万\+?)|(\d+(\.\d+)?[xX倍])|([Qq][Pp][Ss]\s*\d+)|(\d+\s*ms)|(\d+s\s*内)|(提升\s*\d+)|(增长\s*\d+)/

// ─── Internal helpers ───

function findBasicSection(resume: Resume): ResumeSection | undefined {
  return resume.sections.find(s => s.kind === "basic")
}

function findSectionIndex(resume: Resume, section: ResumeSection): number {
  return resume.sections.indexOf(section)
}

function getAllBullets(resume: Resume, kinds: string[]): string[] {
  const bullets: string[] = []
  for (const section of resume.sections) {
    if (kinds.includes(section.kind)) {
      if (section.kind === "experience" || section.kind === "project") {
        for (const item of (section as any).items ?? []) {
          bullets.push(...((item as any).bullets ?? []))
        }
      }
    }
  }
  return bullets.filter(b => b.trim())
}

function countSkillItems(resume: Resume): number {
  let total = 0
  for (const section of resume.sections) {
    if (section.kind === "skill") {
      for (const item of section.items) {
        total += (item as any).items?.filter((x: string) => x.trim()).length ?? 0
      }
    }
  }
  return total
}

// ─── 20 Rules ───

const RULES: ScoreCriterion[] = [
  // ========== Completeness (max 25: 3+3+3+3+3+5+2+3) ==========
  {
    id: "basic-name",
    dimension: "completeness",
    maxScore: 3,
    test: (resume) => {
      const basic = findBasicSection(resume)
      const name = basic?.kind === "basic" ? basic.fields.name?.trim() : ""
      const score = name ? 3 : 0
      const idx = basic ? findSectionIndex(resume, basic) : 0
      const issues = score < 3 && basic != null
        ? [{ id: "basic-name", sectionIndex: idx, type: "critical" as const, title: "缺少姓名", description: "简历首先要告诉 HR 你是谁。", impact: 3, actionType: "scroll" as const, target: { field: "name" } }]
        : []
      return { score, issues }
    },
  },
  {
    id: "basic-title",
    dimension: "completeness",
    maxScore: 3,
    test: (resume) => {
      const basic = findBasicSection(resume)
      const title = basic?.kind === "basic" ? basic.fields.title?.trim() : ""
      const score = title ? 3 : 0
      const idx = basic ? findSectionIndex(resume, basic) : 0
      const issues = score < 3 && basic != null
        ? [{ id: "basic-title", sectionIndex: idx, type: "critical" as const, title: "缺少求职意向", description: "让招聘方一眼知道你想做什么, 避免被认为海投。", impact: 3, actionType: "scroll" as const, target: { field: "title" } }]
        : []
      return { score, issues }
    },
  },
  {
    id: "basic-email",
    dimension: "completeness",
    maxScore: 3,
    test: (resume) => {
      const basic = findBasicSection(resume)
      const email = basic?.kind === "basic" ? basic.fields.email?.trim() : ""
      const score = email ? 3 : 0
      const idx = basic ? findSectionIndex(resume, basic) : 0
      const issues: ScoredIssue[] = []
      if (basic != null) {
        if (!email) {
          issues.push({ id: "basic-email", sectionIndex: idx, type: "critical" as const, title: "缺少邮箱", description: "HR 筛选后第一步就是发邮件联系。", impact: 3, actionType: "scroll" as const, target: { field: "email" } })
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          issues.push({ id: "basic-email", sectionIndex: idx, type: "improve" as const, title: "邮箱格式有误", description: "招聘方常用邮箱搜候选, 错一个字符就联系不到你。", impact: 1, actionType: "scroll" as const, target: { field: "email" } })
        }
      }
      return { score, issues }
    },
  },
  {
    id: "basic-phone",
    dimension: "completeness",
    maxScore: 3,
    test: (resume) => {
      const basic = findBasicSection(resume)
      const phone = basic?.kind === "basic" ? basic.fields.phone?.trim() : ""
      const score = phone ? 3 : 0
      const idx = basic ? findSectionIndex(resume, basic) : 0
      const issues = score < 3 && basic != null
        ? [{ id: "basic-phone", sectionIndex: idx, type: "critical" as const, title: "缺少手机号", description: "约面试最常用的联系方式, 不能空着。", impact: 3, actionType: "scroll" as const, target: { field: "phone" } }]
        : []
      return { score, issues }
    },
  },
  {
    id: "basic-summary",
    dimension: "completeness",
    maxScore: 3,
    test: (resume) => {
      const basic = findBasicSection(resume)
      const summary = basic?.kind === "basic" ? (basic.fields.summary ?? "") : ""
      const score = summary.trim() && summary.length >= 30 ? 3 : 0
      const idx = basic ? findSectionIndex(resume, basic) : 0
      const issues: ScoredIssue[] = []
      if (basic != null) {
        if (!summary.trim()) {
          issues.push({ id: "basic-summary", sectionIndex: idx, type: "improve" as const, title: "缺少个人简介", description: "2-3 句话讲清你的核心能力, 招聘官最先扫的就是这块。", impact: 4, actionType: "ai-chat" as const })
        } else if (summary.length < 30) {
          issues.push({ id: "basic-summary-short", sectionIndex: idx, type: "improve" as const, title: "个人简介太短", description: `当前 ${summary.length} 字, 建议 30-200 字, 讲清"你是谁 + 核心能力 + 求职方向"。`, impact: 3, actionType: "ai-chat" as const })
        } else if (summary.length > 200) {
          issues.push({ id: "basic-summary-long", sectionIndex: idx, type: "info" as const, title: "个人简介偏长", description: `当前 ${summary.length} 字, 招聘官平均只花 6-10 秒扫简历, 简介别超 200 字。`, impact: 1, actionType: "ai-chat" as const })
        }
      }
      return { score, issues }
    },
  },
  {
    id: "exp-count",
    dimension: "completeness",
    maxScore: 5,
    test: (resume) => {
      const expSections = resume.sections.filter(s => s.kind === "experience")
      const expCount = expSections.reduce((sum, s) => sum + (s.kind === "experience" ? s.items.length : 0), 0)
      const score = expCount >= 1 ? 5 : 0
      const issues: ScoredIssue[] = []
      if (expCount === 0) {
        const targetIdx = findBasicSection(resume) ? findSectionIndex(resume, findBasicSection(resume)!) : 0
        issues.push({ id: "exp-count", sectionIndex: targetIdx, type: "critical" as const, title: "缺少「工作经历」板块", description: "工作经历是简历最核心的内容, 没有它评分直接掉一大半。", impact: 12, actionType: "scroll" as const })
      }
      return { score, issues }
    },
  },
  {
    id: "edu-count",
    dimension: "completeness",
    maxScore: 2,
    test: (resume) => {
      const eduSections = resume.sections.filter(s => s.kind === "education")
      const eduCount = eduSections.reduce((sum, s) => sum + (s.kind === "education" ? s.items.length : 0), 0)
      const score = eduCount >= 1 ? 2 : 0
      const issues: ScoredIssue[] = []
      if (eduCount === 0) {
        const targetIdx = findBasicSection(resume) ? findSectionIndex(resume, findBasicSection(resume)!) : 0
        issues.push({ id: "edu-count", sectionIndex: targetIdx, type: "info" as const, title: "缺少「教育背景」板块", description: "对应届生或近 3 年毕业生, 学历是必填项。", impact: 4, actionType: "scroll" as const })
      }
      return { score, issues }
    },
  },
  {
    id: "skill-count",
    dimension: "completeness",
    maxScore: 3,
    test: (resume) => {
      const totalItems = countSkillItems(resume)
      const score = totalItems >= 5 ? 3 : 0
      const issues: ScoredIssue[] = []
      if (totalItems < 5) {
        const skillSec = resume.sections.find(s => s.kind === "skill")
        if (skillSec) {
          const idx = findSectionIndex(resume, skillSec)
          issues.push({ id: "skill-count", sectionIndex: idx, type: "improve" as const, title: `技能偏少 (${totalItems}/5+)`, description: "建议按分类: 编程语言/框架/工具/云服务, 每类列 2-3 项。", impact: 3, actionType: "scroll" as const })
        }
      }
      return { score, issues }
    },
  },

  // ========== Quality (max 25: 5+7+5+4+4) ==========
  {
    id: "bullet-avg-len",
    dimension: "quality",
    maxScore: 5,
    test: (resume) => {
      const bullets = getAllBullets(resume, ["experience", "project"])
      if (bullets.length === 0) return { score: 0, issues: [] }
      const avgLen = bullets.reduce((s, b) => s + b.length, 0) / bullets.length
      const score = avgLen >= 20 && avgLen <= 100 ? 5 : avgLen >= 10 ? 3 : 0
      return { score, issues: [] }
    },
  },
  {
    id: "strong-verb-ratio",
    dimension: "quality",
    maxScore: 7,
    test: (resume) => {
      const bullets = getAllBullets(resume, ["experience", "project"])
      if (bullets.length === 0) return { score: 0, issues: [] }
      const verbHits = bullets.filter(b => STRONG_VERBS.some(v => b.includes(v))).length
      const verbRatio = verbHits / bullets.length
      const score = verbRatio >= 0.7 ? 7 : verbRatio >= 0.4 ? 6 : verbRatio >= 0.2 ? 3 : 0
      return { score, issues: [] }
    },
  },
  {
    id: "total-bullets",
    dimension: "quality",
    maxScore: 5,
    test: (resume) => {
      const bullets = getAllBullets(resume, ["experience", "project"])
      const score = bullets.length >= 6 ? 5 : bullets.length >= 3 ? 2 : 0
      return { score, issues: [] }
    },
  },
  {
    id: "weak-verb-penalty",
    dimension: "quality",
    maxScore: 4,
    test: (resume) => {
      const issues: ScoredIssue[] = []
      let weakVerbCount = 0
      const hasBullets = resume.sections.some(s =>
        s.kind === "experience" && s.items.some(item => (item.bullets ?? []).some(b => b.trim()))
      )
      if (!hasBullets) return { score: 0, issues: [] }
      for (const section of resume.sections) {
        if (section.kind === "experience") {
          const idx = findSectionIndex(resume, section)
          section.items.forEach((item: any, i: number) => {
            const itemBullets = (item.bullets ?? []).filter((b: string) => b.trim())
            const itemWeakVerb = itemBullets.filter((b: string) =>
              WEAK_VERBS.some((w) => b.startsWith(w) || b.startsWith(w + "了")),
            ).length
            if (itemWeakVerb > 0) {
              weakVerbCount += itemWeakVerb
              const itemLabel = item.company?.trim() || `第 ${i + 1} 段经历`
              issues.push({
                id: `weak-verb-${idx}-${i}`,
                sectionIndex: idx,
                type: "improve" as const,
                title: `"${itemLabel}" ${itemWeakVerb} 个要点开头偏口语`,
                description: `"做了 XX" 显得被动, 试试 "主导/设计/推动" 等强动词。`,
                impact: 4,
                actionType: "ai-rewrite" as const,
                target: { itemIndex: i },
              })
            }
          })
        }
      }
      const score = Math.max(0, 4 - weakVerbCount)
      return { score, issues }
    },
  },
  {
    id: "summary-length",
    dimension: "quality",
    maxScore: 4,
    test: (resume) => {
      const basic = findBasicSection(resume)
      const summary = basic?.kind === "basic" ? (basic.fields.summary ?? "") : ""
      const idx = basic ? findSectionIndex(resume, basic) : 0
      const issues: ScoredIssue[] = []
      if (basic != null && summary.trim()) {
        if (summary.length < 30) {
          issues.push({
            id: "summary-length-short", sectionIndex: idx, type: "improve" as const,
            title: "个人简介太短", description: `当前 ${summary.length} 字, 建议 30-200 字, 讲清"你是谁 + 核心能力 + 求职方向"。`, impact: 3, actionType: "ai-chat" as const,
          })
        } else if (summary.length > 200) {
          issues.push({
            id: "summary-length-long", sectionIndex: idx, type: "info" as const,
            title: "个人简介偏长", description: `当前 ${summary.length} 字, 招聘官平均只花 6-10 秒扫简历, 简介别超 200 字。`, impact: 1, actionType: "ai-chat" as const,
          })
        }
      }
      const score = summary.trim() && summary.length >= 30 && summary.length <= 200 ? 4 : summary.trim() && summary.length >= 10 ? 2 : 0
      return { score, issues }
    },
  },

  // ========== Quantification (max 25: 12+5+8) ==========
  {
    id: "digit-ratio",
    dimension: "quantification",
    maxScore: 12,
    test: (resume) => {
      const bullets = getAllBullets(resume, ["experience", "project"])
      if (bullets.length === 0) return { score: 0, issues: [] }
      const quantified = bullets.filter(b => NUM_REGEX.test(b)).length
      const qRatio = quantified / bullets.length
      const score = qRatio >= 0.6 ? 12 : qRatio >= 0.4 ? 8 : qRatio >= 0.2 ? 4 : qRatio > 0 ? 2 : 0
      return { score, issues: [] }
    },
  },
  {
    id: "digit-absolute",
    dimension: "quantification",
    maxScore: 5,
    test: (resume) => {
      const bullets = getAllBullets(resume, ["experience", "project"])
      if (bullets.length === 0) return { score: 0, issues: [] }
      const quantified = bullets.filter(b => NUM_REGEX.test(b)).length
      const score = quantified >= 5 ? 5 : 0
      return { score, issues: [] }
    },
  },
  {
    id: "per-section-digit",
    dimension: "quantification",
    maxScore: 8,
    test: (resume) => {
      const expSections = resume.sections.filter(s => s.kind === "experience")
      const projSections = resume.sections.filter(s => s.kind === "project")
      const allSections = [...expSections, ...projSections]
      if (allSections.length === 0) return { score: 0, issues: [] }
      let compliant = 0
      for (const section of allSections) {
        const items = (section as any).items ?? []
        const hasQuantified = items.some((item: any) =>
          (item.bullets ?? []).some((b: string) => NUM_REGEX.test(b))
        )
        if (hasQuantified) compliant++
      }
      const score = Math.round((compliant / allSections.length) * 8)
      return { score, issues: [] }
    },
  },

  // ========== Keywords (max 25: 10+5+5+5) ==========
  {
    id: "tech-keyword-count",
    dimension: "keywords",
    maxScore: 10,
    test: (resume) => {
      const allBullets = getAllBullets(resume, ["experience", "project"])
      const basic = findBasicSection(resume)
      const summary = basic?.kind === "basic" ? (basic.fields.summary ?? "") : ""
      const allText = [...allBullets, summary].filter(Boolean).join(" ")
      const techHits = new Set<string>()
      TECH_KEYWORDS.forEach((k) => {
        if (new RegExp(k, "i").test(allText)) techHits.add(k)
      })
      const score = techHits.size >= 8 ? 10 : techHits.size >= 5 ? 6 : techHits.size >= 3 ? 3 : techHits.size >= 1 ? 1 : 0
      return { score, issues: [] }
    },
  },
  {
    id: "skill-total",
    dimension: "keywords",
    maxScore: 5,
    test: (resume) => {
      const totalItems = countSkillItems(resume)
      const score = totalItems >= 8 ? 5 : totalItems >= 5 ? 3 : totalItems >= 3 ? 2 : 0
      return { score, issues: [] }
    },
  },
  {
    id: "skill-category",
    dimension: "keywords",
    maxScore: 5,
    test: (resume) => {
      const issues: ScoredIssue[] = []
      const skillSec = resume.sections.find(s => s.kind === "skill")
      if (!skillSec || skillSec.kind !== "skill") return { score: 0, issues: [] }
      const categories = skillSec.items.map(c => c.category?.trim()).filter(Boolean)
      const uniqueCategories = new Set(categories)
      const totalSkills = skillSec.items.reduce((s, c) => s + (c.items?.filter(x => x.trim()).length ?? 0), 0)
      const idx = findSectionIndex(resume, skillSec)
      if (uniqueCategories.size === 1 && totalSkills >= 3) {
        issues.push({
          id: "skill-category", sectionIndex: idx, type: "info" as const,
          title: "技能都堆在一个分类", description: `建议按 "编程语言 / 框架 / 工具 / 云服务" 等分类拆开, 更专业。`, impact: 2, actionType: "scroll" as const,
        })
      }
      const score = uniqueCategories.size >= 3 ? 5 : uniqueCategories.size >= 2 ? 3 : 0
      return { score, issues }
    },
  },
  {
    id: "summary-word-count",
    dimension: "keywords",
    maxScore: 5,
    test: (resume) => {
      const basic = findBasicSection(resume)
      const summaryLen = basic?.kind === "basic" ? (basic.fields.summary?.length ?? 0) : 0
      const score = summaryLen >= 50 ? 5 : 0
      return { score, issues: [] }
    },
  },
]

// ─── scoreResume: main function ───

function getAffectedSectionIndices(resume: Resume, rule: ScoreCriterion): number[] {
  if (rule.id.startsWith("basic-")) {
    const idx = resume.sections.findIndex(s => s.kind === "basic")
    return idx >= 0 ? [idx] : []
  }
  if (rule.id === "exp-count" || rule.id === "weak-verb-penalty") {
    const idx = resume.sections.findIndex(s => s.kind === "experience")
    return idx >= 0 ? [idx] : []
  }
  if (rule.id === "edu-count") {
    const idx = resume.sections.findIndex(s => s.kind === "education")
    return idx >= 0 ? [idx] : []
  }
  if (rule.id === "skill-count" || rule.id === "skill-total" || rule.id === "skill-category") {
    const idx = resume.sections.findIndex(s => s.kind === "skill")
    return idx >= 0 ? [idx] : []
  }
  return resume.sections.length > 0 ? [0] : []
}

export function scoreResume(resume: Resume): ScoredResume {
  const perSectionMap = new Map<number, { score: number; maxScore: number; issues: ScoredIssue[] }>()
  const dimensionScores: Record<Dimension, { score: number; maxScore: number }> = {
    completeness: { score: 0, maxScore: 25 },
    quality: { score: 0, maxScore: 25 },
    quantification: { score: 0, maxScore: 25 },
    keywords: { score: 0, maxScore: 25 },
  }
  const allIssues: ScoredIssue[] = []

  for (const rule of RULES) {
    const result = rule.test(resume)
    dimensionScores[rule.dimension].score += result.score

    const affectedIndices = getAffectedSectionIndices(resume, rule)
    for (const secIdx of affectedIndices) {
      const sec = perSectionMap.get(secIdx) ?? { score: 0, maxScore: 0, issues: [] }
      sec.score += result.score
      sec.maxScore += rule.maxScore
      if (!perSectionMap.has(secIdx)) perSectionMap.set(secIdx, sec)
    }

    for (const issue of result.issues) {
      allIssues.push(issue)
      const sec = perSectionMap.get(issue.sectionIndex)
      if (sec) {
        sec.issues.push(issue)
      }
    }
  }

  const perSection = resume.sections.map((_, i) => {
    const data = perSectionMap.get(i)
    return {
      sectionIndex: i,
      completion: data && data.maxScore > 0 ? Math.round((data.score / data.maxScore) * 100) : 0,
      issues: data?.issues ?? [],
    }
  })

  return {
    perSection,
    overall: {
      score: Math.min(100, Object.values(dimensionScores).reduce((s, d) => s + d.score, 0)),
      dimensions: dimensionScores,
    },
    allIssues: allIssues.sort((a, b) => b.impact - a.impact),
  }
}

// ─── Convenience wrappers ───

export function getSectionCompletion(resume: Resume, sectionIndex: number): number {
  const section = resume.sections[sectionIndex]
  if (!section) return 0
  if (section.kind === "basic") {
    const f = section.fields
    let score = 0
    if (f.name?.trim()) score += 20
    if (f.title?.trim()) score += 20
    if (f.email?.trim()) score += 20
    if (f.phone?.trim()) score += 20
    if (f.summary && f.summary.length > 30) score += 20
    return score
  }
  if (section.kind === "experience") {
    if (section.items.length === 0) return 0
    let score = 30
    const totalBullets = section.items.reduce(
      (s, i) => s + (i.bullets?.filter((b) => b.trim()).length ?? 0),
      0,
    )
    score += Math.min(50, totalBullets * 10)
    const hasQuantified = section.items.some((i) =>
      i.bullets?.some((b) => /\d/.test(b)),
    )
    if (hasQuantified) score += 20
    return Math.min(100, score)
  }
  if (section.kind === "project") {
    if (section.items.length === 0) return 0
    let score = 30
    const totalBullets = section.items.reduce(
      (s, i) => s + (i.bullets?.filter((b) => b.trim()).length ?? 0),
      0,
    )
    score += Math.min(70, totalBullets * 15)
    return Math.min(100, score)
  }
  if (section.kind === "education") {
    if (section.items.length === 0) return 0
    const filled = section.items.filter(
      (i) => i.school?.trim() && i.major?.trim(),
    ).length
    return Math.round((filled / section.items.length) * 100)
  }
  if (section.kind === "skill") {
    if (section.items.length === 0) return 0
    const totalItems = section.items.reduce(
      (s, c) => s + (c.items?.filter((x) => x.trim()).length ?? 0),
      0,
    )
    return Math.min(100, totalItems * 10)
  }
  if (section.kind === "custom") {
    if (!section.items?.length) return 0
    const totalContent = section.items.reduce((s, c) => s + (c.content?.trim().length ?? 0), 0)
    if (totalContent < 30) return 30
    return 100
  }
  return 0
}

export function getSectionHint(resume: Resume, sectionIndex: number): string {
  const section = resume.sections[sectionIndex]
  if (!section) return ""
  if (section.kind === "basic") {
    const f = section.fields
    if (!f.name?.trim()) return "缺姓名"
    if (!f.title?.trim()) return "缺求职意向"
    if (!f.email?.trim()) return "缺邮箱"
    if (!f.phone?.trim()) return "缺手机"
    if (!f.summary || f.summary.length <= 30) return "待写简介"
    return "已完善"
  }
  if (section.kind === "experience") {
    if (section.items.length === 0) return "待添加"
    const totalBullets = section.items.reduce(
      (s, i) => s + (i.bullets?.filter((b) => b.trim()).length ?? 0),
      0,
    )
    if (totalBullets < 3) return `要点偏少 (${totalBullets}/3+)`
    const hasQuantified = section.items.some((i) =>
      i.bullets?.some((b) => /\d/.test(b)),
    )
    if (!hasQuantified) return "缺量化数据"
    return `${section.items.length} 段 · 良好`
  }
  if (section.kind === "project") {
    if (section.items.length === 0) return "待添加"
    return `${section.items.length} 个项目`
  }
  if (section.kind === "education") {
    if (section.items.length === 0) return "待添加"
    return `${section.items.length} 段`
  }
  if (section.kind === "skill") {
    if (section.items.length === 0) return "待添加"
    const totalItems = section.items.reduce(
      (s, c) => s + (c.items?.filter((x) => x.trim()).length ?? 0),
      0,
    )
    if (totalItems < 5) return `技能 ${totalItems}/5+`
    return `${totalItems} 项 · 良好`
  }
  if (section.kind === "custom") {
    if (!section.items?.length) return "待添加"
    const totalContent = section.items.reduce((s, c) => s + (c.content?.trim().length ?? 0), 0)
    if (totalContent < 30) return "内容偏短"
    return `${section.items.length} 条 · 已完成`
  }
  return ""
}

export function getTotalImpact(issues: ScoredIssue[]): number {
  return issues.reduce((s, i) => s + i.impact, 0)
}

export function calculateHealthScore(resume: Resume | null | undefined): number {
  if (!resume) return 0
  return calculateHealthBreakdown(resume).total
}

export function calculateHealthBreakdown(resume: Resume): HealthBreakdown {
  const scored = scoreResume(resume)
  const dimensions = {
    completeness: scored.overall.dimensions.completeness.score,
    quality: scored.overall.dimensions.quality.score,
    quantification: scored.overall.dimensions.quantification.score,
    keywords: scored.overall.dimensions.keywords.score,
  }

  let weakest: HealthBreakdown["weakest"] = "completeness"
  let min = Infinity
  for (const [k, v] of Object.entries(dimensions)) {
    if (v < min) {
      min = v
      weakest = k as HealthBreakdown["weakest"]
    }
  }

  return {
    ...dimensions,
    total: scored.overall.score,
    weakest,
  }
}

export function getAuditIssues(resume: Resume): ScoredIssue[] {
  return scoreResume(resume).allIssues
}
