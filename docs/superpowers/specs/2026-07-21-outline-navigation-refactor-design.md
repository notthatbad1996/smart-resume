# 左侧导航栏重构设计

## 背景

当前简历编辑器左侧导航栏（SectionOutline）功能完整但信息密度偏低、交互反馈平淡。用户在编辑简历时需要频繁在板块间切换，但导航栏只提供了基本的标题列表 + 完成度百分比，缺乏预览信息和快捷操作能力。

## 设计目标

1. **更丰富的信息展示** — 每个板块行带进度条、条目数、问题徽章
2. **更好的交互反馈** — IntersectionObserver 智能追踪视口，拖拽指示线，hover 快捷操作
3. **保持导航栏本质** — 核心仍是大纲导航，不引入复杂的右键菜单或内联编辑
4. **可拖拽面板宽度** — 保持现有 PanelGroup 的 min 0.12 / max 0.28 宽度范围

## 变更范围

仅修改 `src/components/editor/section-outline.tsx`，不动 `EditorPage.tsx`／`PanelGroup`／`section-outline-fab.tsx`。

## 详细设计

### 1. 板块行（Section Row）

```
┌─────────────────────────────────────────────┐
│ ⠿ [▸] 🏢 工作经历  3段  ████████░░  72% ③ [+│
└─────────────────────────────────────────────┘
```

**信息层（从左到右）：**
- 拖拽手柄 `GripVertical` — 不变
- 展开箭头 `ChevronRight` — 对列表型板块显示，点击切换折叠；非列表型不显示箭头，点击直接跳转
- 板块图标 — 不变
- 标题 — 不变
- 条目计数标签 — 对 experience / education / project / skill 显示如 "3段"、"2项"（text-[10px] 灰色）
- **紧凑进度条** — 板块行底部的一条 `h-1 rounded-full` 彩色细条，颜色按完成度梯度：`0-20% → #ef4444`（红），`20-60% → #f59e0b`（黄），`60-100% → #10b981`（绿）。使用 `bg-gradient-to-r` 实现平滑过渡。不与当前 active 状态左边缘指示条冲突
- 完成百分比 — 当前样式保留，≥100% 时显示 Check 图标
- AI 问题徽章 — 保留现有设计，区分 critical（红色）/ improve（橙色）/ info（灰色）
- **hover 操作区** — 鼠标悬停在板块行时右侧浮现操作按钮组，按钮使用 `position: absolute; right: 4px; top: 50%; transform: translateY(-50%)` 定位在行按钮之上，通过 `pointer-events: auto` 穿透点击（行按钮在按钮区域设置 `pointer-events: none`）：
  - `+` — 对列表型板块，添加新条目（调用空条目插入逻辑）
  - `⧉` — 复制板块（duplicate section + items）
  - `🗑` — 删除板块（带确认，避免误触）

**交互：**
- 点击标题（非箭头区域）→ 跳转到板块（仅当无子条目时）或展开/折叠（有子条目时）
- 点击展开箭头 → 切换子条目列表展开
- hover 操作按钮 → 延迟 200ms 显示，避免划过时闪烁

### 2. 子条目列表（Item List）

```
  ├─ 🏢 字节跳动 · 前端工程师    2021-2024   🗑
  ├─ 🏢 阿里巴巴 · 实习生         2020-2021   🗑
```

**信息层：**
- 条目图标（保持不变）
- **条目名称 + 次级信息**：对 experience 显示 "公司 · 职位"，对 education 显示 "学校 · 专业"，对 project 显示 "项目名"，对 skill 显示 "分类名"
- **日期/计数标签**：对 experience/education 显示 date range（若无 endDate 显示 "至今"），对 project 显示要点数，对 skill 显示技能数
- **hover 删除**：右侧出现删除按钮

**全部展开/收起：**
- 当有 ≥2 个可展开板块时，在列表顶部显示一个 `「全部展开」/「全部收起」` 切换按钮（text-[11px]）

### 3. 智能活跃追踪

**IntersectionObserver 方案（替代当前点击追踪）：**
- 在 `EditorForm` 中每个 section wrapper 上添加 `data-section-index`（已有）
- 在 SectionOutline 中用 IntersectionObserver 监听所有这些标记元素
- 哪个板块在视口中的面积最大，自动高亮导航中对应的项
- 用户点击导航项时依然会调用 `scrollIntoView`，点击后 2 秒内锁定高亮不自动切换（避免滚动过程中闪烁）

**实现方式：**
- `useEffect + IntersectionObserver` 在 SectionOutline 内部注册观察者
- 设置 `rootMargin: "-80px 0px -40% 0px"` 补偿顶部工具栏高度
- threshold: `[0, 0.25, 0.5, 0.75, 1]` 精确检测

### 4. BasicInfoCard 优化

- **紧凑化**：移除内联 SVG 图标，改用 text 装饰符（`·` 分隔）
- **健康评分微条**：在卡片右侧或底部显示一个细进度条（整体简历评分），颜色从红到绿渐变
- 支持通过右侧小箭头折叠/展开（默认展开）
- 字段少于 2 个时自动折叠

### 5. AI 教练卡片

- 保留现有设计
- 新增「立即体检」按钮（text-[11px]）
- 显示上次体检的较对时间（from `lastAuditedAt`）
- 固定在导航底部（`mt-auto` 或 sticky）

### 6. 拖拽交互提升

- 拖拽时 not 仅 opacity 变化，在 `ref.current` 上方/下方插入**蓝色指示线**（`h-0.5 bg-accent rounded-full`）
- 指示线通过 hover midY 逻辑判断是 top 还是 bottom，在对应位置渲染一个绝对定位的线条
- 松开后遗留指示线在 300ms 后淡出

### 7. 折叠动画

- 当前使用 `max-h` transition，改为更细腻的缓动：
  - `transition-all duration-300 ease-out-expo`（自定义 cubic-bezier）
  - `max-h` 值从 800 提升到 2000 适应更多子条目

## 不变的部分

- DnD type 名称、数据结构
- `getSectionCompletion` / `getSectionHint` / `useAIAuditStore` 调用方式
- `scrollTo` 工具函数（保留）
- mobile FAB（`section-outline-fab.tsx`）
- EditorPage 中的 PanelGroup 配置
- 导出命名 `SectionOutline` 及其默认导出

## 文件变更

只改一个文件：`src/components/editor/section-outline.tsx`

- 新增 IntersectionObserver 逻辑
- 新增进度条组件（SectionProgressBar）
- 新增 hover actions
- 更改 BasicInfoCard 布局
- 拖拽指示线渲染
- 全部展开/收起状态

## 非目标

- 不引入右键菜单
- 不引入内联编辑
- 不改变路由结构
- 不改变 store 层
- 不增加新依赖
