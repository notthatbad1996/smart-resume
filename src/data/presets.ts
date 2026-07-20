import type { Resume, ResumeSection, Education, Experience, Project, Skill } from "@/types/resume"
import {
  Code2, Server, Layers, Smartphone, Brain, Database,
  Target, Palette, TrendingUp, FileText,
  type LucideIcon,
} from "lucide-react"

export type Direction =
  | "frontend"
  | "backend"
  | "fullstack"
  | "mobile"
  | "algorithm"
  | "data"
  | "product"
  | "designer"
  | "operations"
  | "general"

export type Years = "0" | "1-3" | "3-5" | "5-10" | "10+"

export type Industry =
  | "general"
  | "internet"
  | "finance"
  | "ecommerce"
  | "education"
  | "medical"
  | "enterprise"

export interface DirectionOption {
  value: Direction
  label: string
  icon: LucideIcon
  description: string
}

export interface YearsOption {
  value: Years
  label: string
  description: string
}

export interface IndustryOption {
  value: Industry
  label: string
}

export const DIRECTIONS: DirectionOption[] = [
  { value: "frontend", label: "前端工程师", icon: Code2, description: "Web / 移动 Web" },
  { value: "backend", label: "后端工程师", icon: Server, description: "服务端 / 中间件" },
  { value: "fullstack", label: "全栈工程师", icon: Layers, description: "前后端 + 部署" },
  { value: "mobile", label: "移动端工程师", icon: Smartphone, description: "iOS / Android / 跨端" },
  { value: "algorithm", label: "算法工程师", icon: Brain, description: "推荐 / NLP / CV" },
  { value: "data", label: "数据工程师", icon: Database, description: "数据仓库 / BI" },
  { value: "product", label: "产品经理", icon: Target, description: "B 端 / C 端" },
  { value: "designer", label: "UI/UX 设计师", icon: Palette, description: "交互 / 视觉" },
  { value: "operations", label: "运营", icon: TrendingUp, description: "内容 / 用户 / 增长" },
  { value: "general", label: "通用", icon: FileText, description: "其他职能" },
]

export const YEARS_OPTIONS: YearsOption[] = [
  { value: "0", label: "应届", description: "即将或刚毕业" },
  { value: "1-3", label: "1-3 年", description: "初级 → 中级" },
  { value: "3-5", label: "3-5 年", description: "中高级" },
  { value: "5-10", label: "5-10 年", description: "资深 / 专家" },
  { value: "10+", label: "10 年+", description: "技术专家 / 管理层" },
]

export const INDUSTRIES: IndustryOption[] = [
  { value: "general", label: "通用" },
  { value: "internet", label: "互联网" },
  { value: "finance", label: "金融" },
  { value: "ecommerce", label: "电商" },
  { value: "education", label: "教育" },
  { value: "medical", label: "医疗" },
  { value: "enterprise", label: "企业服务" },
]

const RANDOM_NAMES = [
  "张明", "李婷", "王浩", "刘洋", "陈思远", "杨睿", "黄子轩", "周晓彤", "吴梓豪", "徐婧仪",
  "孙明哲", "马天宇", "朱雨桐", "胡景行", "郭子墨", "何雨欣", "高晨", "林楚瑶", "罗子谦", "梁安琪",
  "郑文博", "韩思齐", "冯一航", "邓佳音", "曹雪松", "彭俊熙", "曾子墨", "萧雨晴", "田宇航", "董安然",
]

export function randomName(): string {
  return RANDOM_NAMES[Math.floor(Math.random() * RANDOM_NAMES.length)]
}

const RANDOM_EMAILS = [
  "hello@resume-demo.com",
  "contact@example.dev",
  "me@portfolio.io",
  "hi@my-site.cn",
]

function randomEmail(name: string): string {
  // 拼音简化的占位,真实使用中用户自己改
  return name
    ? `${name.toLowerCase().replace(/[^\w]/g, "")}@example.com`
    : RANDOM_EMAILS[Math.floor(Math.random() * RANDOM_EMAILS.length)]
}

const id = () => crypto.randomUUID() as string

const basic = (
  name: string,
  title: string,
  location: string,
  summary: string,
  links: { label: string; url: string }[] = [],
): ResumeSection => ({
  kind: "basic" as const,
  id: id(),
  title: "基本信息",
  fields: {
    name,
    title,
    email: randomEmail(name),
    phone: "+86 138 0000 0000",
    location,
    links,
    summary,
  },
})

const exp = (
  company: string,
  role: string,
  startDate: string,
  endDate: string,
  bullets: string[],
): Experience => ({
  id: id(),
  company,
  role,
  startDate,
  endDate,
  bullets,
})

const project = (
  name: string,
  role: string,
  description: string,
  bullets: string[],
  link = "",
): Project => ({
  id: id(),
  name,
  role,
  description,
  bullets,
  link,
})

const edu = (
  school: string,
  major: string,
  degree: string,
  startDate: string,
  endDate: string,
  highlights: string[],
): Education => ({
  id: id(),
  school,
  major,
  degree,
  startDate,
  endDate,
  highlights,
})

const skill = (category: string, items: string[]): Skill => ({
  id: id(),
  category,
  items,
})

const now = () => new Date().toISOString()

export interface Preset {
  id: string
  direction: Direction
  years: Years
  industries: Industry[]
  label: string
  shortLabel: string
  description: string
  build: (opts: { name?: string }) => Resume
}

export const PRESETS: Preset[] = [
  // ==========================================
  // 1. 应届 - 前端
  // ==========================================
  {
    id: "newgrad-frontend",
    direction: "frontend",
    years: "0",
    industries: ["general", "internet"],
    label: "应届前端工程师",
    shortLabel: "应届前端",
    description: "应届/0 年经验,前端开发岗",
    build: ({ name }) => {
      const n = name || randomName()
      return {
        id: id(),
        name: n,
        sections: [
          basic(
            n,
            "前端工程师",
            "北京",
            `北京邮电大学计算机科学应届生, 热爱前端开发, 熟悉 React 生态。在校期间主导过校园活动平台从 0 到 1 建设, 累计服务 5000+ 用户, 期望在互联网公司从事前端开发工作。`,
            [
              { label: "GitHub", url: "https://github.com/example" },
              { label: "个人博客", url: "https://blog.example.com" },
            ],
          ),
          {
            kind: "experience",
            title: "实习经历",
            items: [
              exp("字节跳动", "前端开发实习生", "2024-03", "2024-09", [
                "参与抖音创作者后台营销活动模块开发, 使用 React + TypeScript 重构老旧搭建系统, 页面加载时间从 2.5s 优化至 1.2s, 提升 52%",
                "独立负责直播间福袋互动组件, 接入 WebSocket 实时通信, 支持单直播间 10w+ 并发",
                "封装通用 Hooks 工具库 (useRequest、useVirtualList), 团队内累计引用 200+ 次",
              ]),
              exp("美团", "前端开发实习生", "2023-07", "2023-10", [
                "参与美团商家版订单管理后台开发, 重构筛选器组件库, 减少 40% 代码量",
                "使用 Vitest 编写组件单元测试, 核心组件覆盖率从 30% 提升至 75%",
              ]),
            ],
          },
          {
            kind: "project",
            title: "项目经历",
            items: [
              project(
                "校园活动平台",
                "独立开发",
                "面向高校师生的活动发布与报名平台, 解决校园活动信息分散问题",
                [
                  "从 0 到 1 独立设计并开发, 使用 React + Node.js + MySQL, 服务 5000+ 用户",
                  "实现活动发布、报名、签到、数据统计等 8 大核心功能, 累计支持 200+ 场活动",
                  "GitHub 获得 200+ star, 入选校级优秀课程设计",
                ],
                "https://github.com/example/campus-events",
              ),
              project(
                "在线代码对比工具",
                "前端开发",
                "基于 Monaco Editor 的在线代码 diff 工具",
                [
                  "封装 diff 算法核心, 实现语法高亮、行级 diff 折叠等 6 项高级特性",
                  "前端使用 React + Vite, 通过 Vercel 部署, 日活用户 100+",
                ],
                "https://github.com/example/code-diff",
              ),
            ],
          },
          {
            kind: "education",
            title: "教育背景",
            items: [
              edu("北京邮电大学", "计算机科学与技术", "本科", "2021-09", "2025-06", [
                "GPA 3.8/4.0, 排名 5/120, 获国家奖学金 (前 1%)",
                "ACM 校队成员, 区域赛银奖",
                "英语 CET-6 580 分",
              ]),
            ],
          },
          {
            kind: "skill",
            title: "技能",
            items: [
              skill("编程语言", ["JavaScript", "TypeScript", "Python", "C++"]),
              skill("前端框架", ["React", "Vue", "Next.js", "Vite"]),
              skill("工程化", ["Webpack", "Vitest", "ESLint", "Prettier"]),
              skill("其他", ["Node.js", "MySQL", "Git", "Linux"]),
            ],
          },
        ],
        meta: { templateId: "classic", createdAt: now(), updatedAt: now() },
      } as Resume
    },
  },

  // ==========================================
  // 2. 前端 1-3 年
  // ==========================================
  {
    id: "frontend-1to3",
    direction: "frontend",
    years: "1-3",
    industries: ["general", "internet", "ecommerce"],
    label: "前端工程师 · 1-3 年",
    shortLabel: "前端 1-3 年",
    description: "1-3 年经验,初中级前端开发",
    build: ({ name }) => {
      const n = name || randomName()
      return {
        id: id(),
        name: n,
        sections: [
          basic(
            n,
            "前端工程师",
            "杭州",
            `3 年前端开发经验, 专注 React 生态与中后台系统建设, 主导过 3 个从 0 到 1 项目, 熟悉性能优化与组件库设计。`,
            [{ label: "GitHub", url: "https://github.com/example" }],
          ),
          {
            kind: "experience",
            title: "工作经历",
            items: [
              exp("阿里巴巴", "前端工程师", "2022-07", "至今", [
                "主导淘宝商家营销中台前端架构升级, 引入微前端方案 qiankun, 解决巨石应用问题, 集成 5 个子应用, 首屏加载从 4.2s 降至 1.8s",
                "设计并实现通用活动搭建 SDK, 封装 12 类组件 + 5 类模板, 被营销、会员、店铺 3 个业务线复用, 累计节省 200+ 人日",
                "推动团队 TypeScript 迁移, 覆盖率从 35% 提升至 92%, 线上 P0 故障减少 40%",
              ]),
              exp("滴滴出行", "前端开发工程师", "2021-07", "2022-06", [
                "负责国际化出行页面开发, 支持 12 个国家本地化, 接入 i18n 框架, 解决 RTL/货币/时区等本地化难题",
                "优化 Webpack 构建配置, 构建时间从 8min 降至 2.5min, CI 流水线效率提升 68%",
              ]),
            ],
          },
          {
            kind: "project",
            title: "项目经历",
            items: [
              project(
                "基于 Low-Code 的活动搭建平台",
                "技术负责人",
                "面向运营的活动快速搭建系统, 解决每周 10+ 场活动重复开发问题",
                [
                  "设计拖拽式搭建器架构, 集成 React + 自研 DSL, 支持 20+ 组件类型",
                  "落地 30+ 场活动, 平均搭建周期从 3 天缩短至 4 小时",
                ],
              ),
              project(
                "团队组件库 Gems UI",
                "核心维护者",
                "基于 React + TypeScript 的内部组件库, 统一团队 UI 规范",
                [
                  "沉淀 40+ 通用组件, 文档站使用 VitePress",
                  "推动 3 个业务线接入, 重复代码减少 30%",
                ],
                "https://gems.example.com",
              ),
            ],
          },
          {
            kind: "education",
            title: "教育背景",
            items: [
              edu("浙江大学", "软件工程", "本科", "2017-09", "2021-06", [
                "GPA 3.7/4.0, 校级优秀毕业生",
                "全国大学生软件设计大赛一等奖",
              ]),
            ],
          },
          {
            kind: "skill",
            title: "技能",
            items: [
              skill("前端核心", ["JavaScript (ES6+)", "TypeScript", "HTML5", "CSS3"]),
              skill("框架与库", ["React", "Vue", "Next.js", "qiankun"]),
              skill("工程化", ["Vite", "Webpack", "Rollup", "Turborepo"]),
              skill("其他", ["Node.js", "Jest", "Performance Tuning", "Figma"]),
            ],
          },
        ],
        meta: { templateId: "modern", createdAt: now(), updatedAt: now() },
      } as Resume
    },
  },

  // ==========================================
  // 3. 前端 3-5 年 (高级)
  // ==========================================
  {
    id: "frontend-3to5",
    direction: "frontend",
    years: "3-5",
    industries: ["general", "internet", "ecommerce", "finance"],
    label: "高级前端工程师 · 3-5 年",
    shortLabel: "高级前端 3-5 年",
    description: "3-5 年经验,高级/资深前端",
    build: ({ name }) => {
      const n = name || randomName()
      return {
        id: id(),
        name: n,
        sections: [
          basic(
            n,
            "高级前端工程师",
            "上海",
            `5 年前端经验, 擅长大型应用架构与性能优化。主导过日活千万级产品的架构升级, 团队管理经验 2 年 (带 5 人)。`,
          ),
          {
            kind: "experience",
            title: "工作经历",
            items: [
              exp("蚂蚁集团", "高级前端工程师", "2021-08", "至今", [
                "作为支付宝小程序前端架构组核心成员, 主导 Runtime 性能优化专项, 通过预加载 + 懒加载策略, 小程序冷启动时间从 1.8s 降至 0.9s",
                "设计跨端统一框架 Antmove 的组件协议层, 支持 5 端代码同构, 业务接入效率提升 50%",
                "带 5 人小组, 负责招聘、培养、Code Review, 团队连续两季度绩效 A 占比超 60%",
              ]),
              exp("美团", "前端开发工程师", "2019-07", "2021-07", [
                "负责美团外卖商家版 Web 端开发, 支撑 30w+ 商家日常运营",
                "从 0 到 1 搭建团队组件库 Meituan UI, 沉淀 60+ 组件, 推动 8 个业务线接入",
                "作为 React Native 桥接核心开发者, 完成 12 个 Native 模块封装, 业务方接入成本降低 70%",
              ]),
            ],
          },
          {
            kind: "project",
            title: "项目经历",
            items: [
              project(
                "蚂蚁金服小程序框架",
                "核心开发",
                "亿级用户量级的小程序运行时框架",
                [
                  "设计并实现双线程通信协议, 解决主线程与渲染线程同步难题",
                  "优化首屏渲染管线, FCP 指标提升 35%, 获年度技术突破奖",
                ],
              ),
            ],
          },
          {
            kind: "education",
            title: "教育背景",
            items: [
              edu("复旦大学", "计算机科学与技术", "硕士", "2017-09", "2019-06", [
                "研究方向: 移动 Web 性能优化",
                "发表 CCF-B 类论文 1 篇",
              ]),
            ],
          },
          {
            kind: "skill",
            title: "技能",
            items: [
              skill("前端核心", ["JavaScript", "TypeScript", "WebAssembly", "WebGL"]),
              skill("框架与库", ["React", "Vue", "React Native", "Taro"]),
              skill("架构", ["微前端", "Monorepo", "Serverless", "边缘计算"]),
              skill("其他", ["Node.js", "GraphQL", "Docker", "团队管理"]),
            ],
          },
        ],
        meta: { templateId: "modern", createdAt: now(), updatedAt: now() },
      } as Resume
    },
  },

  // ==========================================
  // 4. 后端 1-3 年
  // ==========================================
  {
    id: "backend-1to3",
    direction: "backend",
    years: "1-3",
    industries: ["general", "internet", "ecommerce"],
    label: "后端工程师 · 1-3 年",
    shortLabel: "后端 1-3 年",
    description: "1-3 年经验,初级到中级后端",
    build: ({ name }) => {
      const n = name || randomName()
      return {
        id: id(),
        name: n,
        sections: [
          basic(
            n,
            "后端工程师",
            "深圳",
            `2 年 Java 后端开发经验, 熟悉 Spring 生态与微服务架构, 主导过订单、营销两个核心链路的稳定性治理。`,
          ),
          {
            kind: "experience",
            title: "工作经历",
            items: [
              exp("腾讯", "后端开发工程师", "2022-07", "至今", [
                "负责微信支付商户系统开发, 接入 50w+ 商户, 日交易笔数 800w+",
                "设计并实现幂等性中间件, 解决高并发场景下的重复支付问题, 资损率从 0.03% 降至 0%",
                "推动 MySQL 分库分表改造, 单表数据量从 5 亿拆分至 8 张表, 查询性能提升 5x",
              ]),
              exp("小米", "Java 开发实习生", "2021-03", "2021-09", [
                "参与米家 IoT 设备管理后台开发, 维护 100+ 设备品类接入",
                "实现设备状态变更 WebSocket 推送, 端到端延迟从 3s 优化至 200ms",
              ]),
            ],
          },
          {
            kind: "project",
            title: "项目经历",
            items: [
              project(
                "分布式幂等中间件 Idempotent",
                "独立开发",
                "基于 Redis + Token 桶的分布式幂等性解决方案",
                [
                  "支持 QPS 1.2w, 平均响应时间 < 5ms",
                  "在公司内部 6 个核心系统接入, 解决重复下单、重复扣款等问题",
                ],
                "https://github.com/example/idempotent",
              ),
            ],
          },
          {
            kind: "education",
            title: "教育背景",
            items: [
              edu("中山大学", "软件工程", "本科", "2018-09", "2022-06", [
                "GPA 3.6/4.0, 学院前 10%",
                "蓝桥杯全国总决赛二等奖",
              ]),
            ],
          },
          {
            kind: "skill",
            title: "技能",
            items: [
              skill("编程语言", ["Java", "Go", "Python", "Shell"]),
              skill("框架与中间件", ["Spring Boot", "Spring Cloud", "MyBatis", "Dubbo"]),
              skill("数据库", ["MySQL", "Redis", "MongoDB", "Elasticsearch"]),
              skill("其他", ["Kafka", "RocketMQ", "Docker", "Kubernetes"]),
            ],
          },
        ],
        meta: { templateId: "classic", createdAt: now(), updatedAt: now() },
      } as Resume
    },
  },

  // ==========================================
  // 5. 后端 3-5 年 (高级)
  // ==========================================
  {
    id: "backend-3to5",
    direction: "backend",
    years: "3-5",
    industries: ["general", "internet", "finance", "ecommerce"],
    label: "高级后端工程师 · 3-5 年",
    shortLabel: "高级后端 3-5 年",
    description: "3-5 年经验,分布式/高并发",
    build: ({ name }) => {
      const n = name || randomName()
      return {
        id: id(),
        name: n,
        sections: [
          basic(
            n,
            "高级后端工程师",
            "北京",
            `5 年后端架构经验, 专注分布式系统与高并发场景, 主导过双 11 级流量系统的全链路稳定性建设, 峰值 QPS 50w+。`,
          ),
          {
            kind: "experience",
            title: "工作经历",
            items: [
              exp("阿里巴巴", "高级后端工程师", "2020-08", "至今", [
                "作为淘宝交易核心链路 Owner, 负责下单、支付、库存一致性, 保障双 11 零资损",
                "设计库存热点扣减方案, 通过 Redis 集群 + 本地缓存 + 异步校对, 热点商品 QPS 提升 8 倍",
                "主导全链路灰度方案, 基于流量染色 + 动态路由, 灰度验证周期从 1 周缩短至 2 小时",
              ]),
              exp("携程", "后端开发工程师", "2018-07", "2020-07", [
                "负责机票搜索服务重构, 从 ES + MySQL 迁移到自研搜索引擎, 搜索 RT 从 200ms 降至 50ms",
                "设计机票动态报价系统, 支持每分钟 100w+ 价格计算",
              ]),
            ],
          },
          {
            kind: "project",
            title: "项目经历",
            items: [
              project(
                "分布式事务解决方案 Seata-TCC",
                "核心贡献者",
                "公司级 TCC 模式分布式事务框架",
                [
                  "解决 Saga 在强一致场景下的不足, 平均事务提交时间 < 100ms",
                  "在公司内 12 个核心业务接入, 跨服务调用一致性问题减少 80%",
                ],
              ),
            ],
          },
          {
            kind: "education",
            title: "教育背景",
            items: [
              edu("清华大学", "计算机科学与技术", "硕士", "2016-09", "2018-06", [
                "研究方向: 分布式系统",
                "国家奖学金, 优秀硕士毕业生",
              ]),
            ],
          },
          {
            kind: "skill",
            title: "技能",
            items: [
              skill("编程语言", ["Java", "Go", "Rust", "C++"]),
              skill("分布式", ["Spring Cloud Alibaba", "Dubbo", "gRPC", "Seata"]),
              skill("存储", ["MySQL", "TiDB", "Redis", "HBase", "Kafka"]),
              skill("运维", ["Kubernetes", "Docker", "Prometheus", "SRE"]),
            ],
          },
        ],
        meta: { templateId: "modern", createdAt: now(), updatedAt: now() },
      } as Resume
    },
  },

  // ==========================================
  // 6. 全栈 3-5 年
  // ==========================================
  {
    id: "fullstack-3to5",
    direction: "fullstack",
    years: "3-5",
    industries: ["general", "internet", "enterprise"],
    label: "全栈工程师 · 3-5 年",
    shortLabel: "全栈 3-5 年",
    description: "3-5 年经验,独立完成产品",
    build: ({ name }) => {
      const n = name || randomName()
      return {
        id: id(),
        name: n,
        sections: [
          basic(
            n,
            "全栈工程师",
            "杭州",
            `4 年全栈经验, 擅长从产品原型到上线运维全链路, 主导过 2 款 SaaS 产品从 0 到 1, 累计付费用户 5000+。`,
          ),
          {
            kind: "experience",
            title: "工作经历",
            items: [
              exp("飞书", "全栈工程师", "2021-04", "至今", [
                "独立负责飞书人力 SaaS 模块开发, 覆盖 200+ 企业客户",
                "使用 Next.js + tRPC + Prisma 技术栈, 实现端到端类型安全, 联调效率提升 40%",
                "设计多租户数据隔离方案, 支持单实例 1000+ 租户",
              ]),
              exp("有赞", "全栈工程师", "2019-07", "2021-03", [
                "参与有赞微商城核心交易链路, 负责前后端核心模块",
                "推动 GraphQL 在团队落地, 减少 60% 重复 API 调用",
              ]),
            ],
          },
          {
            kind: "project",
            title: "项目经历",
            items: [
              project(
                "团队协作 SaaS - Pulse",
                "独立开发",
                "面向小团队的轻量级协作工具, 整合任务、文档、目标管理",
                [
                  "使用 Next.js + Postgres + Supabase, 3 个月完成 MVP",
                  "上线 8 个月付费用户 300+, 月经常性收入 6w+",
                ],
                "https://pulse.example.com",
              ),
            ],
          },
          {
            kind: "education",
            title: "教育背景",
            items: [
              edu("华中科技大学", "信息管理与信息系统", "本科", "2015-09", "2019-06", []),
            ],
          },
          {
            kind: "skill",
            title: "技能",
            items: [
              skill("前端", ["React", "Next.js", "TypeScript", "Tailwind CSS"]),
              skill("后端", ["Node.js", "Python", "tRPC", "GraphQL"]),
              skill("数据库", ["PostgreSQL", "Prisma", "Redis", "Supabase"]),
              skill("DevOps", ["Vercel", "AWS", "Docker", "GitHub Actions"]),
            ],
          },
        ],
        meta: { templateId: "minimal", createdAt: now(), updatedAt: now() },
      } as Resume
    },
  },

  // ==========================================
  // 7. 移动端 3-5 年
  // ==========================================
  {
    id: "mobile-3to5",
    direction: "mobile",
    years: "3-5",
    industries: ["general", "internet"],
    label: "移动端工程师 · 3-5 年",
    shortLabel: "移动端 3-5 年",
    description: "3-5 年经验,iOS / Android / 跨端",
    build: ({ name }) => {
      const n = name || randomName()
      return {
        id: id(),
        name: n,
        sections: [
          basic(
            n,
            "移动端工程师",
            "北京",
            `5 年移动端开发经验, 跨 iOS/Android/React Native 三端, 主导过千万级 DAU 产品的架构升级。`,
          ),
          {
            kind: "experience",
            title: "工作经历",
            items: [
              exp("字节跳动", "高级 iOS 工程师", "2021-03", "至今", [
                "负责抖音 iOS 客户端基础架构, 支撑亿级 DAU",
                "设计并落地模块化方案, 主二进制大小从 380MB 降至 240MB",
                "推动 Swift 迁移, 新代码 Swift 占比 95%, 崩溃率降低 60%",
              ]),
              exp("京东", "Android 开发工程师", "2019-07", "2021-02", [
                "负责京东商城 Android 客户端首页改版, 用户停留时长提升 25%",
                "设计 RecyclerView 性能优化方案, 滑动 FPS 从 45 提升至 58",
              ]),
            ],
          },
          {
            kind: "project",
            title: "项目经历",
            items: [
              project(
                "抖音 iOS 启动优化专项",
                "技术 Owner",
                "亿级 DAU 应用的启动性能优化",
                [
                  "梳理出 32 个启动任务, 通过依赖图并行化、冷启动 + 热启动分离策略",
                  "首屏可交互时间从 2.4s 降至 1.2s, 提升 50%",
                ],
              ),
            ],
          },
          {
            kind: "education",
            title: "教育背景",
            items: [
              edu("北京航空航天大学", "软件工程", "本科", "2015-09", "2019-06", []),
            ],
          },
          {
            kind: "skill",
            title: "技能",
            items: [
              skill("iOS", ["Swift", "Objective-C", "SwiftUI", "Combine"]),
              skill("Android", ["Kotlin", "Java", "Jetpack Compose", "Coroutines"]),
              skill("跨端", ["React Native", "Flutter", "Taro"]),
              skill("架构", ["组件化", "模块化", "性能优化", "逆向工程"]),
            ],
          },
        ],
        meta: { templateId: "classic", createdAt: now(), updatedAt: now() },
      } as Resume
    },
  },

  // ==========================================
  // 8. 算法 3-5 年
  // ==========================================
  {
    id: "algorithm-3to5",
    direction: "algorithm",
    years: "3-5",
    industries: ["general", "internet"],
    label: "算法工程师 · 3-5 年",
    shortLabel: "算法 3-5 年",
    description: "3-5 年经验,推荐/NLP/CV",
    build: ({ name }) => {
      const n = name || randomName()
      return {
        id: id(),
        name: n,
        sections: [
          basic(
            n,
            "算法工程师",
            "北京",
            `4 年推荐系统算法经验, 主导过亿级用户推荐场景的算法迭代, 核心指标 CTR 提升 18%。`,
          ),
          {
            kind: "experience",
            title: "工作经历",
            items: [
              exp("快手", "高级算法工程师", "2021-07", "至今", [
                "负责短视频推荐核心排序模型, 主导 DIN/DIEN 模型落地, 核心场景 CTR 提升 15%",
                "设计多目标融合框架, 在 CTR、完播率、互动率之间取得 Pareto 最优",
                "发表内部技术专利 3 项, 在 KDD/RecSys 投稿 2 篇",
              ]),
              exp("百度", "算法工程师", "2019-07", "2021-06", [
                "参与搜索广告 CTR 预估模型优化, 引入 DeepFM 替代 LR, AUC 提升 0.03",
                "负责凤巢广告召回层, 双塔模型 + 向量检索, 召回率提升 22%",
              ]),
            ],
          },
          {
            kind: "project",
            title: "项目经历",
            items: [
              project(
                "亿级用户推荐系统",
                "核心算法",
                "短视频个性化推荐系统",
                [
                  "设计端到端深度学习排序模型, 处理 100+ 特征",
                  "模型在线推理 P99 延迟 < 30ms, QPS 100w+",
                ],
              ),
            ],
          },
          {
            kind: "education",
            title: "教育背景",
            items: [
              edu("中国科学院大学", "计算机应用技术", "硕士", "2017-09", "2019-06", [
                "研究方向: 深度学习与推荐系统",
                "发表 CCF-A 类论文 1 篇",
              ]),
            ],
          },
          {
            kind: "skill",
            title: "技能",
            items: [
              skill("编程语言", ["Python", "C++", "Scala", "SQL"]),
              skill("深度学习", ["PyTorch", "TensorFlow", "Transformers", "DeepFM"]),
              skill("工具", ["Spark", "Flink", "Ray", "MLflow"]),
              skill("领域知识", ["推荐系统", "广告算法", "自然语言处理"]),
            ],
          },
        ],
        meta: { templateId: "minimal", createdAt: now(), updatedAt: now() },
      } as Resume
    },
  },

  // ==========================================
  // 9. 数据 3-5 年
  // ==========================================
  {
    id: "data-3to5",
    direction: "data",
    years: "3-5",
    industries: ["general", "internet", "finance", "ecommerce"],
    label: "数据工程师 · 3-5 年",
    shortLabel: "数据 3-5 年",
    description: "3-5 年经验,数据仓库/BI",
    build: ({ name }) => {
      const n = name || randomName()
      return {
        id: id(),
        name: n,
        sections: [
          basic(
            n,
            "数据工程师",
            "上海",
            `4 年大数据开发经验, 主导过日增 PB 级数据平台建设, 熟悉 Hadoop / Spark / Flink 全栈技术体系。`,
          ),
          {
            kind: "experience",
            title: "工作经历",
            items: [
              exp("美团", "高级数据工程师", "2021-04", "至今", [
                "负责外卖数据仓库建设, 管理 200+ 核心数据表, 覆盖 500+ 数据应用",
                "设计实时数仓架构, 基于 Flink + Iceberg, 数据延迟从 T+1 降至分钟级",
                "推动数据治理, 表血缘覆盖率从 30% 提升至 95%, 节省存储成本 40%",
              ]),
              exp("平安科技", "数据工程师", "2019-07", "2021-03", [
                "负责保险业务离线数仓 ETL 开发, 日处理数据 20TB+",
                "使用 Airflow 调度 500+ DAG, 调度成功率 99.7%",
              ]),
            ],
          },
          {
            kind: "project",
            title: "项目经历",
            items: [
              project(
                "实时数据中台 - Aurora",
                "技术负责人",
                "面向分析师的实时数据中台",
                [
                  "整合 Kafka + Flink + Doris, 实现端到端秒级数据可见",
                  "服务公司 300+ 数据分析师, 取代 80% 原 T+1 报表",
                ],
              ),
            ],
          },
          {
            kind: "education",
            title: "教育背景",
            items: [
              edu("上海交通大学", "数据科学与大数据技术", "本科", "2015-09", "2019-06", []),
            ],
          },
          {
            kind: "skill",
            title: "技能",
            items: [
              skill("编程语言", ["Python", "Scala", "Java", "SQL"]),
              skill("大数据", ["Spark", "Flink", "Hadoop", "Hive"]),
              skill("存储", ["Kafka", "Iceberg", "Hudi", "Doris", "ClickHouse"]),
              skill("其他", ["Airflow", "dbt", "Dataphin", "数据治理"]),
            ],
          },
        ],
        meta: { templateId: "classic", createdAt: now(), updatedAt: now() },
      } as Resume
    },
  },

  // ==========================================
  // 10. 产品 3-5 年
  // ==========================================
  {
    id: "product-3to5",
    direction: "product",
    years: "3-5",
    industries: ["general", "internet", "ecommerce", "education"],
    label: "产品经理 · 3-5 年",
    shortLabel: "产品 3-5 年",
    description: "3-5 年经验,B 端/C 端产品",
    build: ({ name }) => {
      const n = name || randomName()
      return {
        id: id(),
        name: n,
        sections: [
          basic(
            n,
            "产品经理",
            "杭州",
            `4 年互联网产品经理经验, 主导过 C 端增长和 B 端 SaaS 两条产品线, 擅长数据驱动的产品决策。`,
          ),
          {
            kind: "experience",
            title: "工作经历",
            items: [
              exp("滴滴出行", "高级产品经理", "2021-08", "至今", [
                "负责国际化司机端产品, 服务海外 12 个国家 200w+ 司机",
                "主导司机激励体系改版, 通过 AB 实验优化派单策略, 司机留存率提升 18%",
                "推动司机端产品本地化, 拉美市场 NPS 从 32 提升至 51",
              ]),
              exp("美团", "产品经理", "2019-07", "2021-07", [
                "负责美团商家成长体系, 设计商家等级 + 任务激励, 月活商家增长 30%",
                "主导商家学习中心产品, 沉淀 200+ 课程, 商家日活增长 45%",
              ]),
            ],
          },
          {
            kind: "project",
            title: "项目经历",
            items: [
              project(
                "司机端新版首页改版",
                "产品负责人",
                "面向 200w+ 海外司机的首页改版, 提升核心业务指标",
                [
                  "通过用户调研 + 数据分析, 重构信息架构, 任务接单路径从 5 步缩短至 2 步",
                  "改版上线后, 司机日均接单量提升 22%",
                ],
              ),
            ],
          },
          {
            kind: "education",
            title: "教育背景",
            items: [
              edu("浙江大学", "工业设计", "本科", "2015-09", "2019-06", [
                "辅修计算机, 学院学生会主席",
              ]),
            ],
          },
          {
            kind: "skill",
            title: "技能",
            items: [
              skill("产品能力", ["用户调研", "数据分析", "竞品分析", "需求管理"]),
              skill("工具", ["Axure", "Figma", "SQL", "Python"]),
              skill("方法论", ["用户体验", "增长黑客", "精益创业", "A/B 测试"]),
            ],
          },
        ],
        meta: { templateId: "modern", createdAt: now(), updatedAt: now() },
      } as Resume
    },
  },

  // ==========================================
  // 11. 设计师 3-5 年
  // ==========================================
  {
    id: "designer-3to5",
    direction: "designer",
    years: "3-5",
    industries: ["general", "internet", "finance", "ecommerce"],
    label: "UI/UX 设计师 · 3-5 年",
    shortLabel: "设计师 3-5 年",
    description: "3-5 年经验,交互/视觉/设计系统",
    build: ({ name }) => {
      const n = name || randomName()
      return {
        id: id(),
        name: n,
        sections: [
          basic(
            n,
            "UI/UX 设计师",
            "深圳",
            `5 年互联网产品设计经验, 主导过 2 套设计系统建设, 服务日活百万级 C 端产品和 B 端 SaaS。`,
          ),
          {
            kind: "experience",
            title: "工作经历",
            items: [
              exp("腾讯", "高级 UI 设计师", "2021-04", "至今", [
                "负责微信支付商家版设计系统建设, 沉淀 80+ 组件",
                "主导商户增长改版, 注册转化率提升 32%",
                "建立团队设计走查机制, 还原度从 70% 提升至 95%",
              ]),
              exp("蚂蚁集团", "UI 设计师", "2019-07", "2021-03", [
                "参与支付宝小程序设计语言升级, 主导 6 个核心组件重构",
                "作为商家中台设计 Owner, 服务 100w+ 商家",
              ]),
            ],
          },
          {
            kind: "project",
            title: "项目经历",
            items: [
              project(
                "WePay Design System",
                "设计负责人",
                "面向 B 端商户的统一设计系统",
                [
                  "基于 Figma Variables + Tokens, 支持多品牌主题切换",
                  "推动 12 个业务团队接入, 设计资产复用率提升 60%",
                ],
                "https://wepay-ds.example.com",
              ),
            ],
          },
          {
            kind: "education",
            title: "教育背景",
            items: [
              edu("广州美术学院", "视觉传达设计", "本科", "2015-09", "2019-06", []),
            ],
          },
          {
            kind: "skill",
            title: "技能",
            items: [
              skill("设计工具", ["Figma", "Sketch", "Principle", "After Effects"]),
              skill("专业能力", ["交互设计", "视觉设计", "动效设计", "品牌设计"]),
              skill("协作", ["设计系统", "Design Tokens", "用户研究", "可访问性"]),
            ],
          },
        ],
        meta: { templateId: "modern", createdAt: now(), updatedAt: now() },
      } as Resume
    },
  },

  // ==========================================
  // 12. 运营 1-3 年
  // ==========================================
  {
    id: "operations-1to3",
    direction: "operations",
    years: "1-3",
    industries: ["general", "internet", "ecommerce", "education"],
    label: "运营 · 1-3 年",
    shortLabel: "运营 1-3 年",
    description: "1-3 年经验,内容/用户/活动运营",
    build: ({ name }) => {
      const n = name || randomName()
      return {
        id: id(),
        name: n,
        sections: [
          basic(
            n,
            "运营",
            "北京",
            `3 年互联网运营经验, 擅长内容运营与用户增长, 主导过多个百万级曝光活动。`,
          ),
          {
            kind: "experience",
            title: "工作经历",
            items: [
              exp("小红书", "内容运营", "2022-04", "至今", [
                "负责时尚垂类内容运营, 月均产出 50+ 爆款笔记, 单篇最高曝光 800w",
                "运营 200+ KOL 矩阵, 垂类月活增长 40%",
                "策划双 11 专题活动, 拉动 GMV 增长 120%",
              ]),
              exp("哔哩哔哩", "运营实习生", "2021-03", "2021-09", [
                "参与 UP 主孵化项目, 协助对接 30+ 中腰部 UP 主",
                "策划 B 站校园大使活动, 覆盖 50+ 高校",
              ]),
            ],
          },
          {
            kind: "project",
            title: "项目经历",
            items: [
              project(
                "小红书「OOTD 挑战赛」",
                "主运营",
                "面向 Z 世代用户的穿搭挑战活动",
                [
                  "策划活动玩法, 联动 30+ 品牌参与, 活动 PV 突破 2000w",
                  "话题页 UGC 笔记 5w+, 涨粉 8w+",
                ],
              ),
            ],
          },
          {
            kind: "education",
            title: "教育背景",
            items: [
              edu("中国传媒大学", "传播学", "本科", "2018-09", "2022-06", []),
            ],
          },
          {
            kind: "skill",
            title: "技能",
            items: [
              skill("运营能力", ["内容策划", "用户增长", "数据分析", "活动运营"]),
              skill("工具", ["Excel", "SQL", "PS", "剪映"]),
              skill("其他", ["文案", "社群运营", "商务对接", "小红书生态"]),
            ],
          },
        ],
        meta: { templateId: "minimal", createdAt: now(), updatedAt: now() },
      } as Resume
    },
  },
]

/**
 * 按"方向 → 年限 → 行业"优先级匹配预设
 * 1. 精确匹配: 方向 + 年限 + 行业
 * 2. 方向 + 年限 (任意行业)
 * 3. 同方向内最接近的年限
 * 4. fallback 到 general
 */
export function findPreset(
  direction: Direction,
  years: Years,
  industry: Industry,
): Preset {
  const yearsOrder: Years[] = ["0", "1-3", "3-5", "5-10", "10+"]
  const targetIdx = yearsOrder.indexOf(years)

  // 1. 完全匹配
  let p = PRESETS.find(
    (x) =>
      x.direction === direction &&
      x.years === years &&
      x.industries.includes(industry),
  )
  if (p) return p

  // 2. 方向 + 年限
  p = PRESETS.find((x) => x.direction === direction && x.years === years)
  if (p) return p

  // 3. 同方向最近年限
  const sameDir = PRESETS.filter((x) => x.direction === direction)
  if (sameDir.length > 0) {
    let best = sameDir[0]
    let bestDist = Math.abs(yearsOrder.indexOf(best.years) - targetIdx)
    for (const cand of sameDir) {
      const dist = Math.abs(yearsOrder.indexOf(cand.years) - targetIdx)
      if (dist < bestDist) {
        best = cand
        bestDist = dist
      }
    }
    return best
  }

  // 4. 通用方向最近年限
  const general = PRESETS.filter((x) => x.direction === "general")
  if (general.length > 0) return general[0]

  // 5. 最后兜底
  return PRESETS[0]
}
