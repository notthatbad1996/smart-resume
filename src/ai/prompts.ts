import type { Resume } from "@/types/resume"

// ============================================
// 简历要点改写 (5 种上下文动作)
// ============================================

export type BulletAction = "star" | "quantify" | "shorten" | "formal" | "translate"

export function rewriteBullet(input: string, action: BulletAction = "star"): string {
  const common = `直接输出改写结果, 不要加前缀或解释。保持简洁 (1-2 句话)。`
  switch (action) {
    case "star":
      return `你是一个简历优化助手。请用 STAR 法则 (Situation, Task, Action, Result) 改写以下简历要点, 使其更专业、更有说服力。

原始内容: "${input}"

${common}`

    case "quantify":
      return `你是一个简历量化顾问。以下简历要点缺少具体数据, 请改写时加入合理、可信的量化指标 (百分比、倍数、绝对值等)。

原始内容: "${input}"

${common}
示例风格: "主导核心业务前端架构升级, 接入微前端方案, 首屏加载从 3.5s 降至 1.5s, 提升 57%"`

    case "shorten":
      return `你是一个简历精简专家。以下要点过于冗长, 请压缩到 30 字以内, 但保留核心信息和量化数据。

原始内容: "${input}"

${common}`

    case "formal":
      return `你是一个专业表达顾问。请将以下口语化表达改写为更专业、更适合招聘场景的措辞。

原始内容: "${input}"

${common}`

    case "translate":
      return `你是一个专业翻译。请将以下简历要点翻译为英文, 保持专业、地道、有说服力。

原始内容: "${input}"

直接输出英文结果, 不要加任何中文解释。`

    default:
      return rewriteBullet(input, "star")
  }
}

// ============================================
// 简历整体分析
// ============================================

export function jdAnalysis(resume: Resume, jd: string): string {
  const resumeText = JSON.stringify(resume, null, 2)
  return `你是一个招聘顾问。请分析以下简历与职位描述的匹配度。

职位描述:
${jd}

简历:
${resumeText}

请给出:
1. 总体匹配度评分 (百分比, 整数)
2. 匹配的优势 (列出 3-5 项)
3. 缺失或需要补充的内容 (列出 3-5 项)
4. 针对该职位修改简历的具体建议 (3-5 条)

请用 Markdown 格式输出。`
}

export function customVersion(resume: Resume, jd: string): string {
  const resumeText = JSON.stringify(resume, null, 2)
  return `你是一个简历定制专家。请根据以下目标职位描述, 优化简历内容。

目标职位描述:
${jd}

原始简历:
${resumeText}

请针对该职位优化简历各模块:
1. 调整模块顺序, 优先展示与职位相关的内容
2. 改写工作经历和项目中的要点, 突出与 JD 的匹配点
3. 调整技能分类, 保留相关技能
4. 整个简历突出核心能力

请以 JSON 格式输出完整的定制版简历 (与原简历结构一致, 只修改 sections 内容)。不要加注释或额外说明。`
}

export function score(resume: Resume): string {
  const resumeText = JSON.stringify(resume, null, 2)
  return `你是一个简历评审专家。请评审以下简历, 给出评分和改进建议。

简历:
${resumeText}

请按以下维度评分 (每项 0-100):
1. 内容完整性 - 基本信息、经历、技能等是否齐全
2. 表达质量 - 描述是否专业、有说服力
3. 量化成果 - 是否有量化数据和具体成果
4. 关键词密度 - 是否包含目标行业关键词
5. 格式规范 - 结构是否清晰、一致

请用 Markdown 输出, 每个维度一行, 格式: **维度名**: 评分/100 (评价)`
}

// ============================================
// AI 视角洞察 (招聘官第一视角)
// ============================================

export function recruiterInsight(resume: Resume): string {
  const resumeText = JSON.stringify(resume, null, 2)
  return `你是一个资深互联网公司招聘官, 每天看 50+ 份简历。请以"招聘官第一视角"快速评估以下简历, 像跟同事喝咖啡聊这份简历一样给出真实、直接的反馈。

简历:
${resumeText}

请按以下结构输出 (Markdown 格式):

## 🎯 第一印象
(2-3 句话, 你看完这份简历 30 秒内的真实感受)

## 💡 亮点
(2-3 个做得好的地方, 具体到内容)

## ⚠️ 让人犹豫的地方
(2-3 个会让我在面试前犹豫的问题, 具体到内容)

## 🚀 如果你来改, 优先级最高的一件事
(只说一件事, 最值得改的是什么, 为什么)

语气要求: 真诚、直接、不绕弯子、不要客套话。`
}

// ============================================
// AI 教练聊天 (自由对话)
// ============================================

export function buildChatPrompt(
  resume: Resume | null,
  history: Array<{ role: "user" | "assistant"; content: string }>,
  userMessage: string,
): string {
  const resumeSection = resume
    ? `

## 当前简历概览
- 姓名: ${resume.sections.find((s) => s.kind === "basic")?.kind === "basic" ? resume.sections.find((s) => s.kind === "basic" && s.kind === "basic")?.fields.name : "(未填)"}
- 板块数: ${resume.sections.length}
- 求职意向: ${resume.sections.find((s) => s.kind === "basic")?.kind === "basic" ? resume.sections.find((s) => s.kind === "basic" && s.kind === "basic")?.fields.title : "(未填)"}
- 完整简历数据:
\`\`\`json
${JSON.stringify(resume, null, 2)}
\`\`\``
    : "\n\n(用户尚未创建简历)"

  const historySection = history.length > 0
    ? `\n\n## 之前的对话
${history
  .slice(-6) // 只保留最近 6 轮, 避免太长
  .map((m) => `- ${m.role === "user" ? "用户" : "我"}: ${m.content}`)
  .join("\n")}`
    : ""

  return `你是 Smart Resume 的 AI 求职教练, 也是一位有 10 年经验的资深 HR。你正在和一位求职者对话, 帮助他们优化简历、准备面试、规划职业发展。

你的特点:
- 像朋友一样真诚直接, 不用客套话
- 给具体、可操作的建议, 不说空话
- 善于发现用户自己没意识到的盲点
- 必要时反问用户, 引导他们自己想清楚
- 始终基于用户的实际简历给出针对性反馈, 避免泛泛而谈
${resumeSection}${historySection}

## 用户最新提问
${userMessage}

## 你的回复要求
1. 简短自然, 200 字以内为主 (除非用户明确要求详细分析)
2. 给出具体建议, 引用简历中的实际内容
3. 如果需要用户做选择, 给出 2-3 个清晰选项
4. 结束时, 主动引导下一步: 比如 "需要我帮你改写哪段?" 或 "要不要用 STAR 法则重写要点?"
5. 用中文回复, 口语化, 不要写成报告体`
}

// ============================================
// 空板块 AI 起草
// ============================================

export function generateBullets(
  company: string,
  role: string,
  startDate: string,
  endDate: string,
  count: number = 4,
): string {
  return `你是一个简历写作助手。用户正在添加一段工作经历, 内容还是空的。请基于已知的公司、职位、时间, 起草 ${count} 个高质量的工作要点。

公司: ${company || "(待填)"}
职位: ${role || "(待填)"}
时间: ${startDate || "?"} - ${endDate || "至今"}

要求:
1. 用 STAR 法则, 但保持简洁 (每点 1-2 句话)
2. 尽量包含量化数据 (用户后续会调整)
3. 符合该职位在中国互联网公司的常见工作内容
4. 用动词开头 (主导/负责/设计/实现/优化/推动/搭建)
5. 直接输出要点列表, 每点以 "- " 开头, 不要加任何解释

示例:
- 主导核心业务前端架构升级, 接入微前端方案, 首屏加载从 3.5s 降至 1.5s
- 沉淀 20+ 通用组件至团队组件库, 推动 3 个业务线接入, 重复代码减少 35%`
}
