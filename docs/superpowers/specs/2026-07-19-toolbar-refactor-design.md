# Editor Toolbar Refactoring

## 背景

简历编辑器顶部工具栏存在以下问题：

- **内联定义**：Toolbar 组件直接在 `EditorPage.tsx` 内定义，150+ 行代码，不利于维护
- **功能冗余**：
  - 保存状态同时在 Toolbar `SaveIndicator` 和底部 `StatusBar` 出现
  - 导出 PDF / 预览入口在 Toolbar 和右侧 `LivePreview` 栏重复
- **模板切换无入口**：模板选择器只在 `LivePreview` 侧边栏中（lg+ 才可见），小屏用户无法切换
- **视觉质感应提升**：按钮样式、间距、分组不够精致，达不到成熟产品水准

## 目标

1. 抽出独立 `editor-toolbar.tsx` 组件
2. 按 Figma/Canva 风格重新设计视觉：清晰分组、一致尺寸、专业化
3. 精简功能，消除冗余
4. 响应式适配

## 修改范围

### 1. 新建 `src/components/editor/editor-toolbar.tsx`

核心组件，包含：

| 区域 | 内容 | 说明 |
|------|------|------|
| 左侧 | 简历名称输入 | 可内联编辑，hover 显示边框 |
| 组 1 | 撤销 / 重做 | 图标按钮，tooltip 显示快捷键 |
| `|` | 垂直分割线 | 分组视觉分隔 |
| 组 2 | 模板选择器 | 新增，从 LivePreview 移至 toolbar，全局可用 |
| `\|` | 垂直分割线 | |
| 组 3 | AI 工具箱 | 下拉菜单，带 issue badge，产品差异化功能 |
| `\|` | 垂直分割线 | |
| 组 4 | 预览 / 导出 PDF | 预览为图标按钮，导出为主 CTA |

**接口定义：**

```typescript
interface EditorToolbarProps {
  currentResume: Resume
  updateResume: (r: Resume) => Promise<void> | void
  templateId: string
  onTemplateChange: (id: string) => void
  auditIssueCount: number
  onRunAudit: () => void
  onPreview: () => void
  onExportPDF: () => void
  onJDMatch?: () => void
  onGenerateVersion?: () => void
  onCoach?: () => void
  onSettings?: () => void
}
```

相比原 `ToolbarProps` 移除了：`saveState`, `lastSavedAt`, `onDuplicate`, `onDelete`。

### 2. 修改 `src/pages/EditorPage.tsx`

- 删除内联 `Toolbar` 组件定义
- 删除 `SaveIndicator` 相关导入
- 导入并使用新的 `EditorToolbar`
- 移除 `onDuplicate`, `onDelete` 的传递
- 新增 `setTemplateId` 用于模板切换（已存在 store 中）
- 调整 `Toolbar` 调用 → `EditorToolbar`

### 3. 修改 `src/components/editor/live-preview.tsx`

- 移除“导出 PDF”按钮（由主 toolbar 统一负责）
- 保留模板选择器和全屏预览按钮（预览栏内仍可按需切换模板）

### 4. 无需修改 `ai-toolbar-menu.tsx`

保持现有结构，视觉调整在父组件中体现。

## 视觉规格

### 布局

```
┌──────────────────────────────────────────────────────────────────────────┐
│ [简历名称]  │  ⟳  ⟳  │  模板 ▾  │  AI 工具箱 ▾  │  👁   │  ⬇  导出 PDF  │
└──────────────────────────────────────────────────────────────────────────┘
```

- 高度：`h-10`（40px），比当前 2.5 (10px) + 8 (32px) = 42px 略瘦
- 内边距：`px-4`（左右），垂直居中
- 背景：`bg-background/85 backdrop-blur-md`（保持毛玻璃效果）
- 底部边框：`border-b border-border/60`

### 分组分隔

- 使用 `h-5 w-px bg-border/50` 垂直分割线
- 分割线前后各 1 格 gap

### 按钮样式（Figma 风格）

- **常规按钮**：`variant="ghost" size="sm" h-8`，文字 13px
- **图标按钮**（撤销/重做/预览）：`variant="ghost" size="icon-sm" h-8 w-8`
- **主 CTA（导出 PDF）**：`variant="default" size="sm" h-8`，accent 色
- **模板选择器**：`Select` 组件，`h-8`，`w-[130px]`

### 响应式策略

| 断点 | 行为 |
|------|------|
| `xl+` | 显示全部文字标签 |
| `lg` | 隐藏"预览"文字（仅图标），模板选择器显示缩写 |
| `md` | 隐藏"AI 工具箱"文字（仅图标+badge） |
| `<md` | 简历名自适应宽度，模板选择器宽度收缩 |

### 工具提示

所有图标按钮均使用 shadcn `Tooltip` 显示文字说明 + 快捷键：
- 撤销：`撤销 (⌘Z)`
- 重做：`重做 (⇧⌘Z)`
- 预览：`全屏预览 (⌘/)`
- 导出：不显示 tooltip（已有文字标签）

## 不做的事

- 不修改撤销/重做的逻辑（只改样式和 reactive 绑定）
- 不修改 AI 工具箱的内部功能
- 不修改 StatusBar 组件
- 不修改键盘快捷键处理逻辑
