# Smart Resume 仓库整理与重构计划

> 日期：2026-07-20
> 状态：**待审核** —— 本文档仅作方案说明，未经确认不动代码
> 基线：`pnpm test` 16 文件 / 79 用例全绿，git 工作区干净

---

## 1. 现状盘点

### 1.1 规模

| 区域 | 行数（约） | 说明 |
|---|---|---|
| `src/pages` | 1,800 | 4 个页面，EditorPage 512 行最重 |
| `src/components/editor` | 3,700 | 编辑器核心，20 个文件 |
| `src/components/ai` + `app` + `dashboard` | 3,300 | AI 浮窗、共享 UI、仪表盘 |
| `src/components/template` | 900 | 3 套模板 × ~200 行 |
| `src/store` | 1,200 | **10 个** Zustand store |
| `src/lib` + `hooks` + `ai` + `db` + `data` | 3,300 | 评分引擎 685 行、预设数据 1,204 行 |
| `src/components/ui` | — | shadcn/Base UI 原语（**不在本次整理范围**） |

### 1.2 当前数据流（编辑器核心链路）

```
Input onChange
  → XxxSection.updateItem(i, {...item, field})        # 手写 spread
  → XxxSection.onChange(items)                         # prop 回调
  → EditorForm.updateSection(index, {...section, items})
  → resume-store.editResume(resume)                    # 整份简历替换
  → ① history 快照（2s 防抖） ② IndexedDB 写入（1s 防抖）
  → 全量 re-render EditorForm + LivePreview
```

AI 改写链路是 **4 层 index 回调透传**：

```
EditorPage.handleAIRewrite(sectionIndex, itemIndex, bulletIndex, text)
  → EditorForm (onAIRewrite prop)
  → ExperienceSection / ProjectSection (onAIRewrite prop)
  → BulletEditor (onAIRewrite prop)
  → BulletAIPopover 实际触发
```

### 1.3 结论先行

这个仓库的底子不差（分层清楚、测试有覆盖、持久化有防抖）。主要问题是 **三件事**：

1. **该抽象的没抽象** —— 5 个板块编辑器是同一套代码复制 5 遍；3 套模板是同一套渲染器复制 3 遍。
2. **store 碎** —— 10 个 store 里有 3 个是几十行的"触发器"，本质上是一个事件总线被拆成了三个文件。
3. **有死代码和坏味道堆积** —— 未使用的依赖、失效的 lint、复制两遍的工厂函数、住错文件的组件。

---

## 2. 问题清单（按优先级）

### P0 —— 死代码 / 清理项（零风险，先做）

| # | 问题 | 证据 |
|---|---|---|
| 1 | `react-hook-form` + `@hookform/resolvers` 是**死依赖** | `grep useForm/zodResolver` 全仓库 0 匹配 |
| 2 | `radix-ui` 是**死依赖** | 已完成 Base UI 迁移（见 `.migration/project.md`），源码只 import `@base-ui/react` |
| 3 | **lint 完全失效** | 无 `eslint.config.js` / `.eslintrc`，无 `biome.json`；`pnpm lint` 跑的是裸 `eslint`。README 宣称用 Biome，实际没有配置 |
| 4 | `CardHeader` 组件住在 `ExperienceSection.tsx`，被 Education/Project/Skill 三个文件 import | 跨文件反向依赖，改经历编辑器会动到教育板块 |
| 5 | `components/app/health-score.tsx` 是纯 re-export 文件（3 行） | 无意义间接层 |
| 6 | **"新建空白简历"工厂代码复制了两遍** | `App.tsx` onNewClick 与 `EditorPage.tsx` handleNew 各写了一份相同的 sections 字面量 |
| 7 | `resume-store.ts` 的 `import` 写在第 34 行（函数定义之后） | 能跑但属于事故级写法 |
| 8 | `lib/ai-events.ts` 只是 `chat-trigger-store` 的 re-export 包装 | 两套机制干一件事 |
| 9 | `zustand-computed` 只用于 canUndo/canRedo 两个布尔值 | 为一个 selector 引入一个库 |

### P1 —— 编辑器抽象（本次整理的核心收益）

| # | 问题 | 规模 |
|---|---|---|
| 10 | 5 个板块编辑器（Experience 219 / Education 140 / Project 169 / Skill 117 / Custom 105 行）**重复同一套骨架**：`updateItem`、`moveItem`、Card 外壳、`CardHeader+ItemToolbar` 行、"添加"按钮、Label+Input 网格，各复制 5 遍 | ~750 行，预计可压缩 50–60% |
| 11 | AI 改写回调 4 层透传（见 §1.2），中间层全是"转发函数" | 每加一种 AI 能力要改 4 个文件 |
| 12 | 所有跨层级定位都用**数组下标**（`sectionIndex/itemIndex/bulletIndex`），包括 AI 体检 issue 定位、DOM 锚点（`data-section-index`） | 板块拖拽排序后，未消费的 issue/target 会指错位置 |

### P2 —— 结构与职责

| # | 问题 |
|---|---|
| 13 | `resume-store.ts` 一个文件塞了 4 种职责：简历 CRUD、IndexedDB 防抖持久化队列、旧数据迁移、撤销历史触发 |
| 14 | `EditorPage.tsx` 512 行：快捷键（60+ 行内联）、打印、自动保存、体检编排、三栏布局、4 个弹窗、空状态 Guard 全在一个组件里 |
| 15 | 3 套简历模板（Classic/Modern/Minimal）的 SectionView/ExperienceView/EducationView... 结构完全一致，只有 className 不同 |
| 16 | 文件命名 PascalCase 与 kebab-case 混用（`BasicSection.tsx` vs `bullet-ai-popover.tsx`） |

### P3 —— 可选的加固项（建议单独评估，不混入本次）

- 板块（section）没有稳定 `id`，全靠 `kind + 数组下标` 寻址。若要彻底解决问题 12，需给 section 加 id + DB 迁移 + Zod schema 版本号。
- `SectionWrapper` / `TemplatePreview` 未做 `React.memo`，每次按键全表单重渲染（目前数据层已有结构共享，加 memo 是廉价收益）。
- `resume-scoring.ts` 685 行内含 20 条规则 + 健康分 + 板块完成度，可拆 `rules/` 目录；其中有若干 `as any`。

---

## 3. 编辑表单方案（重点评审项）

现状是**全受控组件**：每个按键都走完整链路 `onChange → editResume → 新 resume 对象 → 全量渲染 + 防抖落盘`。

先给结论：**受控路线是对的，不要换成 react-hook-form**。理由：

- 本应用不是"填完提交"的表单，而是**实时文档编辑器** —— store 里的 resume 是唯一数据源，实时预览、自动保存、AI 体检、健康分全都直接读 store，每次按键都必须同步。
- RHF 的价值在于非受控性能 + 提交时校验，这里两者都用不上；引入它等于在 store 之外再维护一份表单状态并双向同步，纯增复杂度。
- 校验需求很轻（邮箱/手机号正则），现有 `BasicSection` 的 touched 模式已够用，Zod schema 在导入/AI 产出时已做兜底。

真正要解决的是**重复**和**透传**。给三个方案：

### 方案 A：Schema 驱动的通用条目编辑器（推荐）

把"条目列表板块"（经历/教育/项目/技能/自定义）的共性抽成一个引擎，各板块退化为**字段配置**。

新增两个文件：

```
src/components/editor/form/
├── item-list-editor.tsx    # 通用列表壳：卡片 + CardHeader + ItemToolbar + 拖拽 + 添加按钮
└── fields.tsx              # 受控字段原语：TextField / MonthField / BulletsField / TagsField / TextareaAIField
```

使用方式（以工作经历为例，整个板块从 219 行瘦到 ~50 行配置）：

```tsx
// sections/experience-section.tsx
export function ExperienceSection({ sectionIndex }: { sectionIndex: number }) {
  return (
    <ItemListEditor
      sectionIndex={sectionIndex}
      kind="experience"
      addLabel="添加工作经历"
      itemTitle={(item) => ({ title: item.company, subtitle: item.role, placeholder: "新工作经历" })}
      createItem={() => ({ id: crypto.randomUUID(), company: "", role: "", startDate: "", endDate: "", bullets: [""] })}
      fields={[
        { type: "text",  key: "company",   label: "公司", placeholder: "阿里巴巴 / 字节跳动", span: 1 },
        { type: "text",  key: "role",      label: "职位", placeholder: "前端工程师", span: 1 },
        { type: "month", key: "startDate", label: "开始", span: 1 },
        { type: "month", key: "endDate",   label: "结束", allowPresent: true, span: 1 },
        { type: "bullets", key: "bullets", label: "工作要点", ai: true },   // ai: true 自动挂 AI 改写 + 空起草
      ]}
    />
  )
}
```

同时**消灭 4 层透传**：AI 改写改为 store action 直达 ——

```ts
// resume-store 新增（内部完成 history 快照 + 更新）
applyBulletRewrite: (path: { sectionIndex: number; itemIndex: number; bulletIndex: number }, text: string) => void
```

`EditorPage.handleAIRewrite`、`EditorForm` 的 prop 转发、各 Section 的 `onAIRewrite` prop 全部删除，`BulletEditor` 直接调 store。

- 收益：-400~500 行重复代码；新增板块类型 = 写一个配置；AI 能力改动只动一处。
- 风险：UI 回归。骨架抽离后必须保证现有交互（悬停按钮、空态、AI 建议挂载点、`data-*` 锚点）逐一保留。**迁移策略：一次只迁一个板块，每迁一个跑一次测试 + 目检，CustomSection 最后迁**（它结构略有不同）。
- 兼容性：数据模型、store 更新链路、持久化全部不变。

### 方案 B：最小改动 —— 只抽共享件，保留 5 个板块文件

抽 `ItemCard`（卡片壳 + CardHeader + ItemToolbar）、`useItemList(items, onChange)`（updateItem/moveItem/removeItem）两个共享件 + 方案 A 的 store action 直达。各板块文件仍独立存在。

- 收益：-200~300 行；风险最小，UI 几乎不可能回归。
- 代价：字段网格的重复（Label+Input 模式 ×15 处）仍在；新增板块类型照样要复制骨架。

### 方案 C：react-hook-form 重构

**不推荐**，理由见上。附带动作：把 `react-hook-form`、`@hookform/resolvers` 从依赖中移除。

**我的建议：方案 A**。如果评审后想更稳，可以先做 B，把 A 拆成第二阶段。

---

## 4. 其余重构项方案

### 4.1 store 精简（10 → 7）

| 动作 | 说明 |
|---|---|
| 合并 `ai-rewrite-trigger-store` + `chat-trigger-store` → `lib/ai-events.ts` | 两者本质是同一个小型"打开 AI 面板并捎带指令"的事件总线（合计 109 行 → ~50 行一个文件）；删除 `ai-events.ts` 现有的 re-export 包装，让事件总线成为唯一机制 |
| 拆分 `resume-store.ts` | 防抖持久化队列 → `db/persist.ts`；旧数据迁移 → `db/migrations.ts`；store 只留状态与 action |
| 提取 `data/factories.ts` | `createBlankResume()` / `createBlankSection(kind)`，消灭 App.tsx 与 EditorPage 的两处复制 |
| `theme-store` 保留不动 | localStorage 路径与 settings 的 IndexedDB 路径不同，合并无收益 |
| 移除 `zustand-computed` | canUndo/canRedo 改为组件内 `useResumeHistoryStore(s => s.undoStack.length > 0)` |

### 4.2 EditorPage 拆分（512 → ~250 行）

```
src/pages/EditorPage.tsx            # 只留布局编排
src/hooks/useEditorShortcuts.ts     # Cmd+S/Z/N/P/./ / 全部快捷键
src/hooks/useResumeAudit.ts         # 体检编排（自动重跑 + 手动触发 + toast）
src/hooks/useResumePrint.ts         # react-to-print 封装 + 隐藏打印源
src/components/editor/editor-dialogs.tsx  # GenerateDialog / 一键多版本 / PreviewSheet 聚合
```

### 4.3 模板去重（3 × 200 行 → 1 套渲染器 + 3 份样式）

三套模板的 `ExperienceView/EducationView/...` 结构一致，仅 className 不同。抽 `template/shared-views.tsx`，样式以"主题 class 映射"注入：

```tsx
export const classicTheme = { sectionTitle: "text-sm font-bold uppercase ...", itemTitle: "...", ... }
// modern / minimal 各给一份
```

- 收益：新增第 4 套模板 = 写一份 class 映射（~30 行）。
- 风险：视觉像素级回归 → 迁移后对三套模板各截一张 A4 预览图比对。

### 4.4 工程化收尾

- 补 `eslint.config.js`（flat config：ts + react-hooks + react-refresh，与 Vite 模板一致），让 `pnpm lint` 真正可跑；README 的 Biome 表述改为 ESLint（或改用 Biome，二选一，**建议 ESLint**，vite 生态默认、零迁移成本）。
- 删死依赖：`react-hook-form`、`@hookform/resolvers`、`radix-ui`、`zustand-computed`。
- `CardHeader` 从 `ExperienceSection.tsx` 移到 `components/editor/item-card-header.tsx`（方案 A 落地后自然消失）。
- 文件命名统一 kebab-case（P3， churn 大，建议最后做或不做）。

---

## 5. 目标目录结构（落地后）

```
src/
├── ai/                    # 不变（provider 注册 / prompts，现状已清晰）
├── components/
│   ├── ui/                # 不动
│   ├── editor/
│   │   ├── form/              # 新增：ItemListEditor + 字段原语
│   │   ├── sections/          # 瘦身后的 6 个板块配置
│   │   ├── EditorForm.tsx
│   │   ├── SectionWrapper.tsx
│   │   ├── editor-dialogs.tsx # 新增
│   │   └── ...（AI 相关件维持现状）
│   └── template/
│       ├── shared-views.tsx   # 新增
│       └── themes.ts          # 新增：3 份 class 映射
├── data/
│   ├── factories.ts           # 新增
│   ├── presets.ts
│   └── section-templates.ts
├── db/
│   ├── index.ts
│   ├── migrations.ts          # 从 resume-store 迁入
│   └── persist.ts             # 防抖持久化队列
├── hooks/
│   ├── useEditorShortcuts.ts  # 新增
│   ├── useResumeAudit.ts      # 新增
│   └── useResumePrint.ts      # 新增
├── lib/  pages/  store/（7 个）  types/
```

---

## 6. 分阶段实施计划

每个阶段独立交付、独立可回滚，阶段间都跑全量测试。

| 阶段 | 内容 | 预估 | 风险 | 交付物 |
|---|---|---|---|---|
| **0** | 基线确认 | ✅ 已完成 | — | 79 用例全绿（已验证） |
| **1** | P0 清理：删 4 个死依赖、补 eslint flat config、README 更正、工厂函数提取、ai-events 归并、health-score 归位、CardHeader 归位、修 resume-store 的 import 位置 | ~1h | 零 | lint/test/build 三通 |
| **2** | resume-store 拆分（persist/migrations 移出）+ 移除 zustand-computed | ~1h | 低（有现有测试罩着） | store 职责单一 |
| **3** | **编辑器表单方案 A**：form 引擎 + 逐板块迁移 + applyBulletRewrite store 化 | ~半天 | 中（UI 回归） | -400~500 行；板块=配置 |
| **4** | EditorPage 拆分 + trigger store 合并 | ~2h | 中 | EditorPage ~250 行；store 10→7 |
| **5** | 模板去重（shared-views + themes） | ~1.5h | 低（截图比对） | 模板 = 样式映射 |
| **6** | （可选，另行评审）section 稳定 id + DB 迁移、组件 memo、文件命名统一 | 单独评估 | 中高 | 另立文档 |

---

## 7. 验收标准

每个阶段完成后：

1. `pnpm test` 全绿（当前 79 用例 + 新增 helper 的用例：factories / persist 队列 / ItemListEditor 配置渲染）
2. `pnpm build` 通过
3. `pnpm lint` 通过（阶段 1 起生效）
4. 手测走查清单（阶段 3/5 必做）：
   - [ ] 各板块增/删/改/上下移/拖拽排序
   - [ ] 要点 AI 改写（5 种模式）→ 接受/拒绝
   - [ ] Cmd+Z/Cmd+Shift+Z 撤销重做
   - [ ] 自动保存 + 刷新后数据完整
   - [ ] 导出 PDF（三套模板各一）
   - [ ] JSON 导入/导出
   - [ ] AI 体检 issue 跳转锚点仍准确

---

## 8. 需要你决策的点

1. **编辑器方案**：A（schema 驱动，推荐）/ B（最小改动）/ A 但分两期（先 B 后 A）
2. **lint**：补 ESLint flat config（推荐）还是转 Biome
3. **阶段 6**（section 稳定 id、memo、命名统一）：本次做不做，还是另立计划
4. store 合并粒度：10→7 是否接受（trigger 类合并、theme 保留）
