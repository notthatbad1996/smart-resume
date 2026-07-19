# 智能简历前端应用 — 设计文档

- 日期:2026-07-16
- 状态:已确认设计,待写实现计划
- 技术栈:React 19 + Vite 8 + TypeScript + Tailwind CSS 4 + shadcn/ui

---

## 1. 项目定位

面向**求职者**的简历管理与优化工具。核心能力:

- 结构化填写并管理多份简历
- 针对不同岗位投递多版本简历
- AI 辅助生成与润色简历内容
- 多模板预览与 PDF 导出

**非目标**:不做招聘方端、不做社交/人才库、不做简历投递分发。

---

## 2. 技术栈与版本约束

所有依赖使用**最新稳定版本**(以文档定稿日为准)。

| 类别 | 选型 | 用途 |
|---|---|---|
| 框架 | React 19 | UI |
| 构建 | Vite 8 | dev/build |
| 语言 | TypeScript | 全量类型 |
| 样式 | Tailwind CSS 4 | utility 样式 |
| 组件库 | shadcn/ui | 基础组件 |
| 状态 | Zustand | 全局状态 |
| 持久化 | Dexie.js | IndexedDB 封装 |
| 表单 | react-hook-form + zod | 表单与校验 |
| 拖拽 | react-dnd | 模块排序 |
| 图标 | lucide-react | 图标 |
| 打印 | react-to-print | 导出 PDF |
| AI | 前端直接 fetch LLM API | 用户自带 key |

**版本维护约定**:依赖升级时在本表的"使用版本"列追加记录(留空待首次安装后回填)。

---

## 3. 架构与模块划分

### 3.1 目录结构

```
src/
  ai/              AI 适配层(provider 注册、流式调用、prompt 模板)
  components/
    ui/            shadcn/ui 组件
    editor/        简历编辑模块(每个 section 一个组件)
    template/      打印模板渲染组件
  store/           Zustand stores(resume / ai / settings)
  db/              Dexie schema + CRUD 封装
  lib/             工具函数(导入导出、备份、id 生成)
  pages/
    EditorPage     编辑主页(左表单右预览)
    PreviewPage    多模板预览 + 打印导出
    SettingsPage   API Key 配置、provider 切换
  types/           简历 schema + zod 类型
```

### 3.2 模块职责与边界

| 模块 | 职责 | 不做什么 |
|---|---|---|
| `db/` | IndexedDB CRUD,对外暴露 async 方法 | 不直接驱动 UI,不持有内存状态 |
| `store/` | 内存状态 + 调用 `db` 持久化 | 不做 AI 调用,不渲染 UI |
| `ai/` | provider 注册、流式 fetch、prompt 构造 | 不写 IndexedDB,不直接改 resume store |
| `components/editor` | 表单编辑交互 | 不调 AI(只在按钮事件里调 `ai/`) |
| `components/template` | 只渲染,只读 props | 不修改数据 |
| `lib/` | 纯函数工具(导入导出、id) | 无状态、无副作用 |

**约定**:模块间只能通过明确接口交互,避免跨层直接引用。例:`ai/` 返回结果后由 `aiStore` 触发 `resumeStore` 更新,而非 `ai/` 直接写 store。

---

## 4. 数据模型

```typescript
// types/resume.ts
interface Resume {
  id: string
  name: string                 // 简历名(如 "投阿里云版")
  sections: Section[]
  meta: {
    templateId: string
    createdAt: string
    updatedAt: string
  }
}

type Section =
  | { kind: "basic";     title: string; fields: BasicInfo }
  | { kind: "education"; title: string; items: Education[] }
  | { kind: "experience"; title: string; items: Experience[] }
  | { kind: "project";   title: string; items: Project[] }
  | { kind: "skill";     title: string; items: Skill[] }
  | { kind: "custom";    title: string; content: string }

interface BasicInfo {
  name: string
  title: string               // 求职意向
  email: string
  phone: string
  location: string
  links: { label: string; url: string }[]
  summary: string             // 个人简介
}

interface Education {
  id: string
  school: string
  major: string
  degree: string
  startDate: string
  endDate: string
  highlights: string[]
}

interface Experience {
  id: string
  company: string
  role: string
  startDate: string
  endDate: string
  bullets: string[]           // 要点列表(STAR 法则描述)
}

interface Project {
  id: string
  name: string
  role: string
  description: string
  bullets: string[]
  link?: string
}

interface Skill {
  id: string
  category: string            // 如 "编程语言"、"框架"
  items: string[]
}
```

**关键设计**:
- 统一 `sections` 数组,支持增删、拖拽排序,而非写死字段 → 天然支持自定义模块
- 每段经历的 `bullets`/`highlights` 是数组,每个 item 可独立调 AI 生成/润色
- zod schema 派生类型,用于表单校验和导入文件校验

**zod schema 维护**:类型定义和 zod schema 必须同步,新增字段时两处都改。在 `types/resume.ts` 顶部写 zod schema,`interface` 用 `z.infer` 派生,保证二者不脱节。

---

## 5. 状态管理

### 5.1 Store 分层

| Store | 持有状态 | 持久化策略 |
|---|---|---|
| `settingsStore` | API keys、provider、模型参数、当前模板 id | 启动时从 IndexedDB hydrate,变更即写 |
| `resumeStore` | 简历列表 + 当前简历 id + 当前简历对象 | 写操作走 `db` 再更新 store |
| `aiStore` | 请求状态(loading/streaming/error)、当前响应、消息历史 | 不持久化 |

### 5.2 写入路径

**表单编辑**:
```
表单 onChange → resumeStore.updateField() → debounce 500ms → db.put() → 更新 updatedAt
字段失焦 → 立即 flush 一次 db.put()
```

**AI 调用**:
```
点击 AI 按钮 → aiStore 调 ai/ 服务 → 流式回填到目标 item
         → 用户点"接受" → merge 进 resumeStore → 走 db 持久化
         → 用户点"放弃" → 丢弃,不动简历数据
```

**全局**:
- `resumeStore` 每次变更后先调 `db`,成功才更新内存,保证二者不脱节
- `db` 写失败时回滚内存状态并 toast 提示

### 5.3 草稿保护

- 每 30 秒自动保存
- 字段失焦即保存(覆盖 debounce)
- `beforeunload` 在有未写盘数据时提示(正常自动保存基本不会触发)
- IndexedDB 写失败时,试图写一份到 localStorage 作为最后兜底备份

---

## 6. 功能清单

### 6.1 简历管理

- [ ] 多份简历:增、删、改、复制、命名
- [ ] 导入/导出 JSON 文件(备份与迁移)
- [ ] 全局搜索简历内容(跨所有简历的字段匹配)

### 6.2 编辑器

- [ ] 分模块表单:基本信息 / 教育 / 经历 / 项目 / 技能 / 自定义文本模块
- [ ] 模块可增删、拖拽排序、折叠
- [ ] 每段经历富文本要点(bullet list,可增删拖拽)
- [ ] react-hook-form + zod 实时校验(必填、格式、长度)
- [ ] 草稿自动保存(见 5.3)

### 6.3 AI 能力

所有 AI 能力均依赖用户在设置页配置 API key。每个经历 item 旁均有触发按钮。

- [ ] **内容生成/润色**:给一个要点,AI 生成或按 STAR 法则扩充
- [ ] **JD 匹配分析**:粘贴职位描述,AI 分析简历匹配度,给出修改建议
- [ ] **一键多版本**:选目标 JD,AI 自动产出定制版简历(调权重、重排、增删模块),作为**独立新简历**保存,不动原始简历
- [ ] **简历体检**:整体打分 + 逐条出问题(缺项、表达问题、关键词缺失)
- [ ] 流式响应实时回填到界面

**AI 用户接受流程**:
- **润色/JD 分析/体检**:AI 产出后必须由用户点"接受"才 merge 进原简历,避免污染原始数据
- **一键多版本**:AI 产出的是独立新简历(基于原简历派生),不修改原始简历;用户可在产出后继续编辑或删除该新简历

### 6.4 模板预览与导出

- [ ] 3-5 套打印模板(classic / modern / minimal / compact 等,首轮做 3 套)
- [ ] 预览页实时切换模板对比
- [ ] 一键打印导出 PDF(浏览器原生打印 + react-to-print)
- [ ] 打印前预览、纸张边距设置

**模板约定**:每个模板是一组只读 React 组件,接收 `Resume` props 渲染。不修改数据,不调外部 API。

### 6.5 设置

- [ ] API Key 多 provider:OpenAI / Claude / DeepSeek / 自定义 endpoint(OpenAI 兼容)
- [ ] Key 存储模式:默认明文存 IndexedDB,可选加密(用户设密码派生 key)
- [ ] 模型选择、温度、最大 token 等参数
- [ ] 数据备份(导出全部)与清理(清空 IndexedDB)

---

## 7. AI 适配层设计

### 7.1 Provider 抽象

```typescript
// ai/provider.ts
interface AIProvider {
  id: string                   // "openai" | "claude" | "deepseek" | "custom"
  name: string
  chatStream(req: ChatRequest): AsyncIterable<string>
  validateKey(): Promise<boolean>
}

interface ChatRequest {
  model: string
  messages: { role: "system" | "user" | "assistant"; content: string }[]
  temperature?: number
  maxTokens?: number
}
```

### 7.2 Prompt 模板

所有 prompt 集中在 `ai/prompts.ts`,按能力分函数导出:
- `promptRewriteBullet(input)`
- `promptMatchJD(resume, jd)`
- `promptCustomVersion(resume, jd)`
- `promptScore(resume)`

**维护约定**:prompt 改动只在此文件,不在组件里拼字符串,便于迭代和版本化。

---

## 8. 错误处理

| 场景 | 处理 |
|---|---|
| LLM 调用失败 | 展示错误 + 重试按钮,不动简历数据 |
| LLM 流式中断 | 保留已收到的部分,用户可接受或放弃 |
| IndexedDB 写失败 | toast 提示,尝试内存备份到 localStorage |
| 导入文件 schema 不符 | 拒绝导入并指出不符字段 |
| API key 无效 | 首次调用校验,失败引导去设置页 |
| 打印导出失败 | 提示用浏览器原生打印兜底 |

---

## 9. 维护与扩展

### 9.1 新增依赖

1. 选最新稳定版
2. 在 §2 技术栈表追加一行
3. commit message 注明"新增依赖:xxx@version"

### 9.2 新增简历字段

1. 在 `types/resume.ts` 同步改 zod schema 和派生 interface
2. 在对应 section 的编辑组件加表单字段
3. 在所有模板组件加渲染分支
4. 跑一遍导入/导出校验

### 9.3 新增 AI provider

1. 在 `ai/provider.ts` 实现 `AIProvider` 接口
2. 在设置页加 provider 选项
3. 测试流式响应和 key 校验

### 9.4 新增模板

1. 在 `components/template/` 下新增一组 React 组件
2. 在模板注册表追加 id 和组件映射
3. 预览页自动支持切换(从注册表读列表)

### 9.5 文档维护

- 每次改动涉及架构/数据模型/功能清单时,同步更新本设计文档
- commit message 注明"更新设计文档:xxx"
- 本文档与代码同仓库,放 `docs/superpowers/specs/`