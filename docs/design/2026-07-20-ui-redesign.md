# Smart Resume UI Redesign

> 状态：待评审
> 改动范围：仅 UI，不触及数据层、Store、路由、API

---

## 一、设计原则

| 原则 | 说明 |
|------|------|
| 去 emoji | 全部替换为 Lucide 图标或纯文字，零残留 |
| 信息密度适中 | 减少边框/分割线的视觉重量，用间距和字重分层 |
| 操作可见 | 不依赖 hover 发现功能（移动端无 hover），但又不让常显按钮堆成噪音 |
| 语言一致 | 全中文界面，去掉「大写英文标签」式的排版（`uppercase tracking-wider`） |
| 可访问基线 | 足够的对比度（WCAG AA）、可点击区域 ≥ 44px、Tab 顺序合理 |

---

## 二、设计 Token

```css
/* 当前痛点 */
--border: hsl(240 5% 84%);        /* 边框略重，多个边框叠加时显杂乱 */
--bg-card: hsl(0 0% 100%);        /* 卡片白色 */
--bg-secondary: hsl(240 5% 96%);  /* 卡片内部底色 */

/* 调整方向 */
--border-muted: hsl(240 4% 90%);  /* 更淡的边框，减少视觉噪音 */
--radius-sm: 6px;                  /* 卡片圆角缩小 */
--radius-md: 10px;                 /* 原 12px 略大 */
```

颜色：复用现有主题（目前支持 light/dark），不改色板。

字体：保持系统字体栈，标题用 `font-semibold` 替代 `font-bold`，正文 `text-sm` 不变。

---

## 三、逐模块改版方案

### 3.1 页面布局

**现状**：
- `<aside>` 大纲面板 + 编辑区 + 预览三栏可拖拽
- 顶部 toolbar 粘性定位

**改动**：
- 大纲面板改为更窄的「章节导航」条（`max-width: 200px`），只显示 section 标题 + 状态点，去掉 item 级别的展开树
- 编辑区和预览的分隔条样式调细（1px → 1px，颜色 `--border-muted`）
- 小于 lg 时大纲面板完全移除（已通过 SectionOutlineFAB 兜底）

### 3.2 Toolbar（编辑器顶栏）

**现状**：`h-10 px-4 border-b ... flex items-center gap-1`

**改动**：
- 高度增至 `h-12`，增加点击区域
- 简历名称左对齐，右侧按「文档操作」「AI 工具」「预览导出」分组
- 撤销/重做按钮 从 `icon-xs` 改为 `icon-sm`，增加可点区域
- 模板选择器 下拉项增加预览缩略图（远期，本次只加 tooltip）
- AI 工具按钮统一收进「AI」dropdown（现状已部分做）

### 3.3 编辑器编辑区

#### 3.3.1 SectionWrapper（板块卡片）

**现状**：
```
┌──────────────────────────────────────────┐
│ 🔽 工作经历  ✓  ⬆ ⬇ 🗑️                │ header: 11px uppercase tracking
│ ┌────────────────────────────────────┐   │ body: p-4
│ │ 条目卡片...                         │   │
│ └────────────────────────────────────┘   │
│              + 添加工作经历               │
└──────────────────────────────────────────┘
```

**问题**：
- 两层卡片嵌套视觉重（SectionWrapper 有圆角边框，内部 ItemCard 也有圆角边框）
- header 的大写英文排版不适合中文
- hover 才显示的操作按钮（⬆⬇🗑️）在触屏上不可见

**改动**：
```
┌──────────────────────────────────────────┐
│ 工作经历                    ⬆ ⬇ · · ·   │ header: 14px semibold, 无边框
├──────────────────────────────────────────┤
│ 条目卡片...                               │ 无额外边框，直接展示内容
│                                          │
│              + 添加工作经历               │
└──────────────────────────────────────────┘
```

- 去除 SectionWrapper 的外部 border，用 `border-b border-muted` 分隔相邻板块
- header 高度压缩，`h-10`，标题 14px semibold
- 操作按钮（上移、下移、删除）常显，不再 hover 显现
- AI 建议卡片（SectionAICard）不再单独嵌套卡片，改为「底栏提醒条」：`bg-accent/5 px-3 py-2 border-t`

#### 3.3.2 ItemCard（条目卡片）

**现状**：
- 两层边框（SectionWrapper + Card）
- 内部 `bg-secondary/20` 底色
- 标题区域 `ItemCardHeader` + `ItemToolbar` 并排
- grid 字段 `grid-cols-1 sm:grid-cols-2 gap-3`

**改动**：
- 去掉内部 Card 的 border，只保留上下 `border-b border-muted` 分隔行
- 底色改为 `bg-background`（与编辑区背景一致）
- 字段间距 `gap-4`，label 字号 `text-xs`（11px → 12px）
- 每段经历/项目之间用 `h-px bg-muted` 细线分隔，而不是完整的卡片边框
- 折叠状态：标题行右侧加入 `(N 项)` 计数值，折叠后显示摘要（首条 bullet 前 40 字）

#### 3.3.3 BulletEditor（要点编辑器）

**现状**：
- 每条要点是一个 textarea + AI 改写按钮（hover 显现）+ X 删除按钮（hover 显现）+ 字数统计
- 三色边框（dashed/amber/green）

**改动**：
- AI 改写按钮改为一个穿透式的「✨」按钮固定在每条右下角
- 字数统计合并到右下角，格式 `30字 ✓`（良好）/ `12字 ⚠`（过短）
- 空要点行不再显示虚线框，改为与普通行一致但 placeholder 有更高对比度
- 删除按钮 `tabIndex={-1}` 已加，保留
- Cmd+Enter 快捷键提示在底部按钮旁："Ctrl+Enter 快速添加"

#### 3.3.4 BasicSection（基本信息）

**现状**：
- 三个 `FieldGroup`（基本信息、个人简介、社交链接），每个都有图标 + 完成度
- `SmartField` 组件带校验反馈

**改动**：
- 合并为单列布局，不再分三个子组（减少视觉层级）
- 字段 `grid-cols-1 sm:grid-cols-2`，不再有额外的子组边框
- 个人简介改为 Textarea 全宽（`col-span-2`）
- 校验反馈样式不变（绿色勾、红色错误信息）

#### 3.3.5 添加板块

**现状**：底部 `border-2 border-dashed` 区域 + 5 个按钮 + 模板弹出菜单

**改动**：
- 改为一个简单的 "＋ 添加板块" 按钮，点击后打开底部弹出面板（sheet from bottom）
- 面板内按分类展示（工作/教育/项目/技能/自定义），每个带简短描述和图标
- 去除所有 emoji（📄💼🎓 等替换为 Lucide 图标）
- 模板（"用示例填充"）内嵌在每个板块项中，`text-muted-foreground` 灰色文字链接

### 3.4 AI 功能

#### 3.4.1 AI 体检卡片（SectionAICard）

**现状**：
- 红色/橙色边框的独立卡片，内嵌在 SectionWrapper 底部
- 问题列表 + 忽略按钮 + 跳转按钮

**改动**：
- 改为 SectionWrapper 底部的「通知条」：`bg-accent/3 border-t border-accent/10`，无圆角边框
- 每条 issue 一行：图标（info/critical）+ 标题 + 影响分数 + 跳转链接
- 忽略按钮改为行末 `×` 按钮
- 不再额外显示总影响分（已在页面顶部的 AuditSummaryBanner 展示）

#### 3.4.2 AI 教练浮窗

**现状**：右侧 sheet + 聊天视图 + 会话历史

**改动**：
- 宽度从 400px 增至 440px
- 聊天输入框固定底部，不随内容滚动
- 侧边栏会话列表宽度从 240px 缩至 200px
- 消息气泡：用户右对齐（bg-primary）、AI 左对齐（bg-secondary），均不覆盖全宽

#### 3.4.3 AI 体检汇总横幅（AuditSummaryBanner）

**现状**：黄色背景横幅，显示问题数和预计加分

**改动**：
- 改为编辑器顶部的「常驻 bar」（在 toolbar 下方，编辑区上方）
- `h-10 bg-accent/5 border-b` 样式
- 不再随时间自动消失，一直显示直到所有问题被处理
- 点击可展开为完整列表

### 3.5 仪表盘

**现状**：简历卡片预览 + 健康分环 + 最近动态

**改动**：
- 简历卡片：去掉阴影（`shadow`），改用 `border` + `hover:border-accent`
- 健康分环：从 `ring`（SVG 圆环）改为 `solid`（进度条）为默认，`ring` 作为可选
- 操作按钮（编辑/复制/删除/导出）从悬停显现改为常显图标按钮
- 「最近动态」改为「快速操作」：新建 / 导入 / 生成示例，去掉时间线

### 3.6 设置页

**现状**：竖排表单 + API Key 输入 + 模型配置

**改动**：
- 改为左导航 + 右内容的两栏布局（240px + flex）
- 导航项：通用 / AI 服务 / 账号
- 各字段间距统一 20px
- API Key 输入框增加 `type="password"` + 切换可见性按钮
- 模型参数（temperature/maxTokens）收起为「高级设置」折叠面板

### 3.7 Emoji 移除清单

| 文件 | 替换方案 |
|------|----------|
| `data/presets.ts` — `emoji` 字段 | 删除该字段，preset 卡片用方向图标代替 |
| `data/section-templates.ts` — `emoji` 字段 | 删除，用 Lucide 图标组件 |
| `components/editor/EditorForm.tsx` — AddSection 按钮中的 ✨ | 替换为 `Sparkles` 图标 |
| `components/app/empty-state.tsx` — 可能含 emoji | 审查并替换 |
| `components/editor/BulletEditor.tsx` — 字数统计 | 纯文字（已无 emoji） |
| `components/editor/editor-toolbar.tsx` | 审查 |
| `pages/EditorPage.tsx` — toast 消息中的 ✨ | 去掉 emoji |
| `store/ai-audit-store.ts` — toast | toast 纯文字 |

---

## 四、实施顺序（建议）

| 批次 | 内容 | 预估 |
|------|------|------|
| 1 | 去 emoji（纯替换，零风险） | ~30 分钟 |
| 2 | SectionWrapper 简化（去边框/改标题/操作常显） | ~1 小时 |
| 3 | ItemCard 简化 + BulletEditor 优化 | ~1 小时 |
| 4 | BasicSection 合并字段组 | ~30 分钟 |
| 5 | 添加板块改为 sheet 面板 | ~1 小时 |
| 6 | AI 通知条 + 体检横幅 | ~1 小时 |
| 7 | 仪表盘 / 设置页微调 | ~1 小时 |
| 8 | 全量走查 + 修复回归 | ~1 小时 |

---

## 五、不动的部分

- 数据模型（types/resume.ts、db/）
- Store 结构（store/）
- AI 服务层（ai/）
- 路由
- 模板渲染（template/ClassicTemplate 等，仅替换 emoji）
- 测试

---

## 六、验收标准

- [ ] 不存在 emoji（排查 `[\x{1F300}-\x{1F9FF}]` 范围）
- [ ] 编辑区无卡片嵌套（SectionWrapper 无独立 border）
- [ ] 操作按钮常显（非 hover 触发）
- [ ] 信息层级：间距 > 边框 > 底色
- [ ] 所有 `uppercase tracking-wider` 的中文标签改为正常字重
- [ ] 触屏可完成全部编辑操作（无 hover 依赖）
- [ ] `pnpm test` 全绿
- [ ] `pnpm build` 通过
