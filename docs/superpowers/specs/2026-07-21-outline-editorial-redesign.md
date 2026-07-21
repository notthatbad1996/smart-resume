# 左侧导航栏 Editorial 杂志风重构

## 设计方向

Editorial / Magazine 风格：高 whitespace、字体驱动、左金线层级、无卡片边框。

## 整体布局

```
┌─────────────────────────────┐
│  [个人信息概览 - 极简]       │
│                             │
│  工作经历  ●  3段            │  ← 活跃态：左金线 + 金底色
│  ├ 字节跳动 · 前端           │
│  ├ 阿里巴巴 · 实习           │
│                             │
│  教育背景  ○  2段            │  ← 非活跃态
│  ├ 北京大学 · 计算机         │
│                             │
│  ─────────────────────       │
│  AI 教练                     │
│  [⌘.]                       │
└─────────────────────────────┘
```

## 视觉系统

### 板块行
- 活跃态：左 2px 金线 + `bg-accent/[0.04]` 底色
- 非活跃态：无左侧线，hover 时 `bg-cream`
- 标题：`text-sm font-medium`（活跃态 `font-semibold text-foreground`）
- 状态圆点：gold（进行中）sage（完成）gray（空）
- 计数：`tabular-nums text-[10px] text-muted-foreground/50`
- 底部进度条：1px 半透明色条
- hover 操作按钮在右侧淡入
- 拖拽柄完全不可见，hover 行时最左侧淡入

### 子条目
- 左连接线延续层级（`border-l border-border/15 pl-3 ml-9`）
- 文字：`text-xs text-foreground/65`
- hover：`bg-cream`
- 无边框、无卡片

### 基本字段
- 在"基本信息"板块下展开，左连接线 + 极简 label-value 行
- label `text-[10px] text-muted-foreground/40` width-8
- value `text-xs text-foreground/70`

### AI 教练卡片（底部固定）
- 最小化设计
- 与导航区之间用 `h-px bg-border/10` 分割
- 仅在底部固定，不随滚动

## 间距体系

- 板块间：`space-y-4 px-3`
- 板块内标题行：`py-3`
- 条目间：`space-y-0.5`
- 缩进层级：`ml-9`

## 颜色规则

- 背景：`bg-background`（暖白 hsl 40 20% 99%）
- hover：`bg-cream`（hsl 40 35% 96%）
- 活跃态背景：`bg-accent/[0.04]` + 左 2px 金线
- 文字层级：标题 `text-foreground/85` → 条目 `text-foreground/65` → 元信息 `text-muted-foreground/50`
- 状态圆点：金（进行中）绿（完成）灰（空）

## 交互规则

- 拖拽柄：`opacity-0` 默认，行 hover 时淡入
- hover 操作按钮（+ 复制 删除）：`opacity-0` 默认，行 hover 时在右侧淡入
- 条目 hover 删除：`opacity-0` 默认，hover 时淡入
- 点击板块标题行：跳转到表单该板块
- 删除确认：AlertDialog 组件 + toast 撤销
- 全文无卡片边框，无阴影

## 文件变更

只修改 `src/components/editor/outline/` 目录下的文件：
- `section-row.tsx` — 重写样式为 editorial 风格
- `item-row.tsx` — 重写样式
- `progress-bar.tsx` — 保持现有
- `ai-coach-card.tsx` — 最小化设计
- `index.tsx` — 调整间距、移除卡片化
- `utils.ts` — 无变化
- `use-outline-state.ts` — 无变化
