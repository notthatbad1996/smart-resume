# 简历编辑器 UX 改造设计

## 背景

当前简历编辑器功能丰富但体验割裂: 编辑与预览分离、AI 功能散落、评分系统各自为政、缺少操作回溯能力。本次改造聚焦于"使用体验闭环"。

## 改造范围

### 核心原则
1. **不改变现有功能** — AI 体检/改写/JD 匹配/版本生成/教练对话等全部保留, 只优化交互位置
2. **所有分数同源** — completion%、health score、audit issues 来自同一个评分引擎
3. **所有操作可追溯** — 每个编辑操作可 undo/redo 并有 diff 展示
4. **利用 shadcn** — 不重复造轮子, 优先使用项目中已有的 shadcn/ui 组件

### 架构总览

```
resume-history-store  ←──  resume-store.updateResume()
(undo/redo 快照)           │
                           ├──→ resume-scoring  ←── 唯一评分引擎
                           │       ├── perSection[].completion%
                           │       ├── perSection[].issues[]
                           │       └── overall.score + dimensions
                           │
                           └──→ LivePreview (右侧栏)
                                    ResumeRenderer 实时渲染
```

### 文件变更

#### 新建文件 (7 个)

| # | 文件 | 职责 |
|---|------|------|
| 1 | `src/lib/resume-scoring.ts` | 统一评分引擎 — 所有评分的唯一数据源 |
| 2 | `src/store/resume-history-store.ts` | 快照式 undo/redo — 拦截所有 updateResume |
| 3 | `src/components/editor/live-preview.tsx` | 实时预览面板 — 右侧栏替换 AI Copilot |
| 4 | `src/components/editor/section-ai-card.tsx` | 段落级 AI 卡片 — 可折叠建议 |
| 5 | `src/components/editor/ai-toolbar-menu.tsx` | 全局 AI 工具箱 — 工具栏统一入口 |
| 6 | `src/components/app/diff-view.tsx` | 通用 diff 展示 — 行级增删标记 |
| 7 | `src/components/app/unified-score-ring.tsx` | 统一分数环 — 替代 HealthScore |

#### 修改文件 (10 个)

| # | 文件 | 改动 |
|---|------|------|
| 1 | `src/pages/EditorPage.tsx` | 3 栏布局改为 大纲/表单/预览；工具栏加 AI 菜单 + undo/redo 按钮；⌘Z/⌘⇧Z 改连新 history store |
| 2 | `src/components/template/TemplatePreview.tsx` | 抽出 `ResumeRenderer` 纯渲染层，`TemplatePreview` 包装 print 逻辑 |
| 3 | `src/components/editor/EditorForm.tsx` | AuditSummaryBanner 改用 resume-scoring.ts 数据 |
| 4 | `src/components/editor/SectionWrapper.tsx` | 底部加 SectionAICard 插槽；completion 改从 scoring 引擎获取 |
| 5 | `src/components/editor/section-ai-suggestions.tsx` | 增强：展示 diff → 确认应用 / 忽略；数据源切到 scoring engine issues |
| 6 | `src/components/editor/textarea-with-ai.tsx` | AI 改写结果用 DiffView 展示, 用户接受后再写入 |
| 7 | `src/store/resume-store.ts` | updateResume() 入口调用 resume-history-store.pushSnapshot() |
| 8 | `src/components/editor/section-outline.tsx` | completion% 和 hint 改用 scoring engine；组件本身和行为不动（保留拖拽） |
| 9 | `src/components/app/health-score.tsx` | 删除 calculateHealthScore/calculateHealthBreakdown, HealthScore UI 改为包装 UnifiedScoreRing |
| 10 | `src/components/editor/section-completion.ts` | 导出函数改为转发到 resume-scoring.ts（向后兼容过渡期） |

#### 删除文件 (3 个)

| # | 文件 | 原因 |
|---|------|------|
| 1 | `src/components/editor/ai-copilot-sidebar.tsx` | 功能迁移到 SectionAICard + AIToolbarMenu |
| 2 | `src/store/ai-activity-store.ts` | 被 resume-history-store.ts 取代 |
| 3 | `src/components/editor/ai-audit-rules.ts` | 规则逻辑全部并入 resume-scoring.ts |

---

## 模块设计

### 1. 统一评分引擎 (`src/lib/resume-scoring.ts`)

纯函数模块，零依赖。作为 completion%、health score、audit issues 的唯一数据源。

#### 核心类型

```typescript
type Dimension = "completeness" | "quality" | "quantification" | "keywords"

interface ScoreCriterion {
  id: string
  dimension: Dimension
  sectionKind?: ResumeSection["kind"]  // undefined = 全局规则
  maxScore: number
  test: (resume: Resume, section?: ResumeSection) => {
    score: number
    issues: ScoredIssue[]
  }
}

interface ScoredIssue {
  id: string
  sectionIndex: number
  type: "critical" | "improve" | "info"
  title: string
  description: string
  impact: number        // maxScore - score, 表示还能加多少分
  actionType: "ai-rewrite" | "ai-draft" | "ai-chat" | "scroll" | "manual"
  target?: { itemIndex?: number; bulletIndex?: number; field?: string }
  oldText?: string      // 用于 diff 展示
  newText?: string
}

interface SectionScore {
  sectionIndex: number
  completion: number    // 0-100
  issues: ScoredIssue[]
}

interface ScoredResume {
  perSection: SectionScore[]
  overall: {
    score: number       // 0-100
    dimensions: Record<Dimension, { score: number; maxScore: number }>
  }
  allIssues: ScoredIssue[]
}
```

#### 规则表 (共计 ~20 条, 维持 4 维度 × 25 = 100 分)

| 维度 | 规则 id | 满分 | 判定 |
|------|---------|------|------|
| completeness | basic-name | 3 | name 非空 |
| | basic-title | 3 | title 非空 |
| | basic-email | 3 | email 非空 |
| | basic-phone | 3 | phone 非空 |
| | basic-summary | 3 | summary 长度 ≥30 |
| | exp-count | 5 | experience items ≥1 |
| | edu-count | 2 | education items ≥1 |
| | skill-count | 3 | skill 总项数 ≥5 |
| quality | bullet-avg-len | 5 | 平均长度 20-80 字 |
| | strong-verb-ratio | 7 | 强动词使用率 ≥70% |
| | total-bullets | 5 | exp+proj bullet 数 ≥6 |
| | weak-verb-penalty | 4 | 无弱动词开头 |
| | summary-length | 4 | 简介 30-200 字 |
| quantification | digit-ratio | 12 | 含数字 bullet 比例 ≥40% |
| | digit-absolute | 5 | 含数字 bullet 数 ≥5 |
| | per-section-digit | 8 | 每段 exp/proj 都有数字 |
| keywords | tech-keyword-count | 10 | 技术关键词 ≥8 |
| | skill-total | 5 | skill items 总数 ≥8 |
| | skill-category | 5 | skill categories ≥3 |
| | summary-word-count | 5 | 简介 ≥50 字 |

#### 缓存策略

`scoreResume` 在每次 resume 变化时都应重新计算 (因为 completion/issue 需要实时反馈)。为避免无谓重算, 组件层使用 `useMemo` 包裹:

```typescript
const scored = useMemo(() => scoreResume(resume), [resume])
```

引擎本身保持纯函数, 不做内部缓存。

#### 导出函数

```typescript
export function scoreResume(resume: Resume): ScoredResume

// 以下为便捷包装, 由旧调用点过渡使用
export function getSectionCompletion(resume: Resume, sectionIndex: number): number
export function getSectionHint(resume: Resume, sectionIndex: number): string
export function calculateHealthScore(resume: Resume): number
export function calculateHealthBreakdown(resume: Resume): HealthBreakdown
export function getAuditIssues(resume: Resume): ScoredIssue[]
```

`getSectionCompletion` / `calculateHealthScore` / `getAuditIssues` 都从 `scoreResume` 的一次调用中取值, 天然一致。

---

### 2. 快照式 Undo/Redo (`src/store/resume-history-store.ts`)

#### 接口

```typescript
interface ResumeSnapshot {
  id: string
  resume: Resume
  label: string        // 操作描述: "修改姓名", "AI 改写工作经历"
  timestamp: number
  oldText?: string     // 用于 diff
  newText?: string
  target?: { sectionIndex?: number; itemIndex?: number; bulletIndex?: number }
}

interface ResumeHistoryState {
  undoStack: ResumeSnapshot[]
  redoStack: ResumeSnapshot[]
  pushSnapshot: (resume: Resume, label: string, opts?: { oldText?: string; newText?: string; target?: ResumeSnapshot["target"] }) => void
  undo: () => Resume | null
  redo: () => Resume | null
  canUndo: boolean
  canRedo: boolean
  lastSnapshot: () => ResumeSnapshot | null   // 用于展示 diff
}
```

#### 集成方式

在 `resume-store.ts` 的 `updateResume()` 中自动 push snapshot:

```typescript
// resume-store.ts (添加)
import { useResumeHistoryStore } from "./resume-history-store"

updateResume: (resume) => {
  const prev = get().resumes.find(r => r.id === resume.id)
  if (prev) {
    useResumeHistoryStore.getState().pushSnapshot(prev, "编辑简历")
  }
  // ... 原有更新逻辑
}
```

规则:
- 栈大小上限 50, 超过时丢弃最早的
- 防抖: 同一次编辑会话中 (同一字段连续输入), 首次输入 push, 之后 3 秒内不再 push (避免打字时疯狂快照), 只在 3 秒间隔后或点按其他字段时触发下一次 push
- `resume-history-store` 只驻内存, 不持久化到 IndexedDB
- 空值安全: `pushSnapshot` 在 resume 为 null/undefined 时静默跳过

---

### 3. Live Preview (`src/components/editor/live-preview.tsx`)

#### 从 TemplatePreview 中提取 ResumeRenderer

```
TemplatePreview (当前: 含 print ref + 模板选择器 + 打印按钮)
  └─ ResumeRenderer (新抽出的纯渲染组件)
       ├─ props: resume, templateId, activeSectionIndex
       ├─ 用 IntersectionObserver 监听 activeSectionIndex → 自动滚动 + 高亮
       └─ 无 print 逻辑, 无外部操作按钮
```

#### LivePreview 组件

```tsx
interface LivePreviewProps {
  resume: Resume
  templateId: string
  activeSectionIndex?: number
  onTemplateChange: (id: string) => void
  onFullscreen: () => void
}
```

- 使用 shadcn `ScrollArea` 包裹 ResumeRenderer
- 顶栏使用 shadcn `Select` 做模板切换 + `Button`"全屏" + `Button`"导出 PDF"
- `activeSectionIndex` 变化时, 自动滚动到对应 section 位置
- 无 AI 功能, 专注展示

#### EditorPage 布局变化

```tsx
// 当前 (xl+)
<div className="xl:grid-cols-[260px_1fr_var(--ai-panel-width,360px)]">
  <aside><SectionOutline /></aside>
  <main><EditorForm /></main>
  <aside><AICopilotSidebar ... /></aside>
</div>

// 改为 (xl+)
<div className="xl:grid-cols-[260px_1fr_1fr]">
  <aside><SectionOutline /></aside>
  <main><EditorForm /></main>
  <aside><LivePreview ... /></aside>
</div>
```

lg 断点:
```
grid-cols-[260px_1fr_1fr]  →  outline 隐藏 (走 FAB)
```
<lg:
```
grid-cols-1fr  →  预览走底部抽屉
```

---

### 4. AI 三层嵌入

#### 第一层: 字段级 AI (`textarea-with-ai.tsx` 增强)

- 所有文本字段 (summary, bullets, description, 自定义内容) 统一接入
- AI 改写结果通过 `DiffView` 展示, 用户确认后才写入
- 接受后自动 push 到 history store

```tsx
// 交互流
原文本 → 点击 ✨ → AI 请求 → DiffView 展示(红色删/绿色增)
  → [接受] → updateResume → history.pushSnapshot(含 oldText/newText)
  → [拒绝] → 关闭, 不做任何修改
```

#### 第二层: 段落级 AI 卡片 (`src/components/editor/section-ai-card.tsx`)

```tsx
interface SectionAICardProps {
  sectionIndex: number
  issues: ScoredIssue[]         // 来自 scoring engine
  totalImpact: number           // 该段还能加多少分
}
```

- 使用 shadcn `Collapsible` 实现折叠
- 每条 issue 显示: `Badge`(critical/improve/info) + 标题 + 描述 + `Button`(操作)
- `Button` 文本来自 `issue.actionType`: "AI 改写"/"AI 起草"/"去填写" 等
- 操作成功后该 issue 自动消失 (scoring engine 重算后 issue 列表更新)

#### 第三层: 全局 AI 工具箱 (`src/components/editor/ai-toolbar-menu.tsx`)

```tsx
// 基于 shadcn DropdownMenu
<DropdownMenu>
  <DropdownMenuTrigger>🤖 AI 工具箱</DropdownMenuTrigger>
  <DropdownMenuContent>
    <DropdownMenuGroup>
      <DropdownMenuItem>🔍 全面体检</DropdownMenuItem>
      <DropdownMenuItem>🎯 JD 匹配分析</DropdownMenuItem>
      <DropdownMenuItem>📝 生成定制版本</DropdownMenuItem>
      <DropdownMenuItem>💬 AI 教练对话</DropdownMenuItem>
      <DropdownMenuItem>⚙️ AI 设置</DropdownMenuItem>
    </DropdownMenuGroup>
  </DropdownMenuContent>
</DropdownMenu>
```

在当前 toolbar 的"体检"按钮位置替换为此菜单。

---

### 5. Diff View (`src/components/app/diff-view.tsx`)

```tsx
interface DiffViewProps {
  oldText: string
  newText: string
  mode?: "inline" | "side-by-side"
  className?: string
}
```

- 使用 [diff](https://www.npmjs.com/package/diff) 包做 word-level diff
- inline 模式: 同一文本区内, 删除内容红色背景+删除线, 新增内容绿色背景
- side-by-side 模式: 左右分栏对比
- 所有 AI 改写/建议预览 统一下使用此组件
- 零配置, 只依赖 `diff` (轻量, 无 UI 依赖)

---

### 6. Unified Score Ring (`src/components/app/unified-score-ring.tsx`)

替代 `HealthScore` 组件, 数据源改为 `resume-scoring.ts`。

```tsx
interface UnifiedScoreRingProps {
  score: number          // 0-100, 从 scoring engine 获取
  size?: "sm" | "md" | "lg"
  showLabel?: boolean
  variant?: "ring" | "solid"
  breakdown?: { score: number; maxScore: number }[]   // 4 维度展开
  className?: string
}
```

- 使用 shadcn `Tooltip` 显示维度详情 (hover 时弹出四个维度的进度条)
- 颜色规则: ≥80 绿色, ≥50 黄色, <50 灰色

---

## 数据流

### 一次编辑操作的完整闭环

```
1. 用户在表单编辑字段
       │
2. resume-store.updateResume(newResume)
       │
       ├──→ resume-history-store.pushSnapshot(oldResume, "编辑 X")
       │       undoStack.push(oldResume)
       │       redoStack.clear()
       │
       ├──→ resume-scoring.scoreResume(newResume)
       │       ├── overall.score       → 工具栏 UnifiedScoreRing
       │       ├── perSection[].completion  → SectionWrapper 进度条
       │       ├── perSection[].issues → SectionAICard
       │       └── allIssues           → 缓存, 供 AuditSummaryBanner 使用
       │
       └──→ LivePreview (ResumeRenderer) 自动重渲染
               └── React props 变化 → 模板重新绘制
```

### 一次 AI 改写的完整闭环

```
1. 用户点击 ✨ AI 改写按钮
2. textarea-with-ai 调 AI API
3. 展示 DiffView(oldText, newText)
4. 用户审阅
   ├── [接受]
   │     ├── updateResume(改写后)
   │     ├── history-store.pushSnapshot(含 oldText/newText)
   │     ├── scoring-engine 重算 → 相关 issue 可能消失
   │     └── LivePreview 同步更新
   │
   └── [拒绝]
         └── 关闭, 中间状态清零
```

---

## 过渡策略

为防止一次性改动导致大面积故障, 按以下顺序分批上线:

### Phase 1: Live Preview (独立可测)
1. 从 `TemplatePreview` 抽出 `ResumeRenderer`
2. 创建 `LivePreview` 组件
3. EditorPage 改布局, 右侧换预览
4. 此时 AI Copilot 侧边栏仍在 (`lg:hidden`, `xl:flex` 共存过渡)

### Phase 2: 统一评分引擎 (纯函数, 可独立测试)
1. 新建 `resume-scoring.ts`, 写完整规则表 + 测试
2. 逐个替换调用点: `section-completion.ts` → forwarding → `health-score.tsx` → `ai-audit-rules.ts`
3. 确认 per-section/overall/audit 数据一致后删除旧文件

### Phase 3: AI 嵌入表单
1. 创建 `SectionAICard` + `AIToolbarMenu`
2. 移除 `AICopilotSidebar`
3. 增强 `textarea-with-ai.tsx` 集成 DiffView

### Phase 4: Undo/Redo + Diff
1. 创建 `resume-history-store.ts`
2. 在 `resume-store.ts` 入口集成 pushSnapshot
3. 创建 `DiffView` 组件
4. EditorPage 快捷键改连新 store, toolbar 加 undo/redo 按钮
5. 删除 `ai-activity-store.ts`

---

## 未包含在本次改造中的事项

- 右侧预览在 <lg 屏幕上的具体展示方式 (先保留 HTML 预览+底部抽屉)
- AI 教练对话的交互模式 (暂时保留现有 chat sheet)
- 模板编辑/自定义 (超出编辑器 UX 范围)
