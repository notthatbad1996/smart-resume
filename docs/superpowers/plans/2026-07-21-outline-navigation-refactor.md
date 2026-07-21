# 左侧导航栏重构 — 实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) for syntax tracking.

**Goal:** 重构 `SectionOutline` 组件，增强信息密度、交互反馈和操作便捷性

**Architecture:** 单一文件修改 (`src/components/editor/section-outline.tsx`)，不引入新依赖、不动 store、不改变外部接口。内部提取新子组件（SectionProgressBar）并增强现有组件

**Tech Stack:** React 19 + TypeScript + Tailwind CSS 4 + react-dnd + Lucide icons

## Global Constraints

- 只改 `src/components/editor/section-outline.tsx`
- 不引入新 npm 依赖
- 所有导出命名保持不变（`SectionOutline` + default export）
- 维持 `section-outline-fab.tsx`、`EditorPage.tsx`、`PanelGroup` 不变

---
### Task 1: 智能活跃追踪（IntersectionObserver）

**Files:**
- Modify: `src/components/editor/section-outline.tsx`

**Interfaces:**
- Consumes: 现有的 `[data-section-index]` DOM 属性（由 EditorForm 渲染）
- Produces: `activeSectionIndex` 状态在组件内自动更新

- [ ] **Step 1: 新增 IntersectionObserver hook**

在 `SectionOutline` 组件内新增一个 `useEffect`，使用 `IntersectionObserver` 监听 `document.querySelectorAll('[data-section-index]')` 元素，找到视口内面积最大的板块索引并设置 `activeIndex`。

```typescript
// 在 SectionOutline 内部，替换 setActiveIndex 的来源
const sectionElements = useMemo(() => {
  // 每次 sections 变化时重新查询
  return document.querySelectorAll('[data-section-index]')
}, [sections])

useEffect(() => {
  if (sectionElements.length === 0) return

  const entriesMap = new Map<Element, number>
  sectionElements.forEach((el, i) => entriesMap.set(el, i))

  const observer = new IntersectionObserver(
    (entries) => {
      let maxRatio = 0
      let maxIdx = activeIndex ?? 0
      for (const entry of entries) {
        const idx = entriesMap.get(entry.target)
        if (idx === undefined) continue
        if (entry.intersectionRatio > maxRatio) {
          maxRatio = entry.intersectionRatio
          maxIdx = idx
        }
      }
      if (maxRatio > 0) {
        setActiveIndex(maxIdx)
      }
    },
    {
      rootMargin: "-80px 0px -40% 0px",
      threshold: [0, 0.1, 0.25, 0.5, 0.75, 1],
    },
  )

  sectionElements.forEach((el) => observer.observe(el))
  return () => observer.disconnect()
}, [sectionElements])
```

- [ ] **Step 2: 保留点击跳转的手动高亮锁定**

在 `jumpTo` 和 `jumpToItem` 函数中，设置 `activeIndex` 后锁定 1.5 秒不允许 observer 覆盖：

```typescript
const lockRef = useRef(false)
const lockTimerRef = useRef<ReturnType<typeof setTimeout>>()

const jumpTo = (sectionIndex: number) => {
  setActiveIndex(sectionIndex)
  lockRef.current = true
  if (lockTimerRef.current) clearTimeout(lockTimerRef.current)
  lockTimerRef.current = setTimeout(() => { lockRef.current = false }, 1500)
  scrollTo(document.querySelector(`[data-section-index="${sectionIndex}"]`))
}
```

observer 回调中第一行加 `if (lockRef.current) return`。

- [ ] **Step 3: 验证**

```bash
npm run dev
```
在浏览器中打开编辑器，滚动验证导航高亮自动跟随视口变化。

- [ ] **Step 4: Commit**

```bash
git add src/components/editor/section-outline.tsx
git commit -m "feat(outline): add IntersectionObserver active tracking"
```

---
### Task 2: 板块行增强 — 进度条 + 计数标签 + hover 操作

**Files:**
- Modify: `src/components/editor/section-outline.tsx`

**Interfaces:**
- Produces: `SectionProgressBar` 子组件

- [ ] **Step 1: 创建 SectionProgressBar 子组件**

在 `SectionOutline` 组件文件内新增渲染函数/组件：

```tsx
function SectionProgressBar({ completion }: { completion: number }) {
  const color =
    completion < 20 ? "bg-red-400/60" :
    completion < 60 ? "bg-amber-400/60" :
    "bg-emerald-400/60"
  return (
    <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-border/10 rounded-full overflow-hidden">
      <div
        className={`h-full rounded-full transition-all duration-500 ${color}`}
        style={{ width: `${completion}%` }}
      />
    </div>
  )
}
```

- [ ] **Step 2: 在板块行渲染中嵌入进度条**

在 `SectionDraggableRow` 的返回内容中，在按钮容器的 `relative` 基础上，在按钮底部添加进度条：

```tsx
{/* 在按钮内部底部插入 */}
<SectionProgressBar completion={completion} />
```

同时给该 `<button>` 添加 `relative overflow-hidden` 类。

- [ ] **Step 3: 添加条目计数标签**

在 `SectionDraggableRow` 的 props 中新增 `itemCount?: number`，在标题后显示：

```tsx
{itemCount !== undefined && (
  <span className="text-[10px] text-muted-foreground/50 shrink-0 mr-1">
    {itemCount}
  </span>
)}
```

在 `SectionOutline` 的 map 循环中计算 count：

```typescript
const itemCount = section.kind !== "basic"
  ? `${(section as { items: unknown[] }).items?.length ?? 0}段`
  : undefined
```

- [ ] **Step 4: 添加 hover 操作按钮**

在 `SectionDraggableRow` 的 button 内部右侧（在 issue badge 后面），添加 hover 操作区：

```tsx
{/* hover 操作区 */}
<div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity duration-150 pointer-events-none">
  {showItems && (
    <button
      onClick={(e) => { e.stopPropagation(); onAddItem?.() }}
      className="pointer-events-auto size-5 rounded-sm hover:bg-accent/20 flex items-center justify-center text-muted-foreground/40 hover:text-accent transition-colors"
      title="添加条目"
    >
      <Plus className="size-3" />
    </button>
  )}
  <button
    onClick={(e) => { e.stopPropagation(); onDuplicate?.() }}
    className="pointer-events-auto size-5 rounded-sm hover:bg-accent/20 flex items-center justify-center text-muted-foreground/40 hover:text-accent transition-colors"
    title="复制板块"
  >
    <Copy className="size-3" />
  </button>
  <button
    onClick={(e) => { e.stopPropagation(); onDelete?.() }}
    className="pointer-events-auto size-5 rounded-sm hover:bg-destructive/20 flex items-center justify-center text-muted-foreground/40 hover:text-destructive transition-colors"
    title="删除板块"
  >
    <Trash2 className="size-3" />
  </button>
</div>
```

新增 imports：
```typescript
import { ..., Plus, Copy, Trash2 } from "lucide-react"
```

新增 props 到 `SectionDraggableRow`：
```typescript
itemCount?: string
onAddItem?: () => void
onDuplicate?: () => void
onDelete?: () => void
```

在 `SectionOutline` 的 map 中传入：
```typescript
itemCount={itemCount}
onAddItem={showItems ? () => addItem(section, index) : undefined}
onDuplicate={() => duplicateSection(index)}
onDelete={() => deleteSection(index)}
```

在 SectionOutline 中新增三个处理函数：
```typescript
const addItem = (section: ResumeSection, index: number) => {
  if (!resume || !('items' in section)) return
  const blank = createBlankItem(section.kind)
  const items = [...section.items, blank]
  const nextSections = [...resume.sections]
  nextSections[index] = { ...section, items } as ResumeSection
  editResume({ ...resume, sections: nextSections, meta: { ...resume.meta, updatedAt: new Date().toISOString() } })
}

const duplicateSection = (index: number) => {
  if (!resume) return
  const section = resume.sections[index]
  const copy = JSON.parse(JSON.stringify(section)) as ResumeSection
  copy.id = crypto.randomUUID()
  if ('items' in copy) {
    copy.items = copy.items.map((item: { id: string }) => ({ ...item, id: crypto.randomUUID() }))
  }
  const nextSections = [...resume.sections]
  nextSections.splice(index + 1, 0, copy)
  editResume({ ...resume, sections: nextSections, meta: { ...resume.meta, updatedAt: new Date().toISOString() } })
}

const deleteSection = (index: number) => {
  if (!resume || resume.sections.length <= 1) return
  const nextSections = resume.sections.filter((_, i) => i !== index)
  editResume({ ...resume, sections: nextSections, meta: { ...resume.meta, updatedAt: new Date().toISOString() } })
}
```

需要新增 `createBlankItem` 辅助函数：
```typescript
function createBlankItem(kind: string): Record<string, unknown> {
  const id = crypto.randomUUID()
  switch (kind) {
    case "experience": return { id, company: "", role: "", startDate: "", endDate: "", bullets: [] }
    case "education": return { id, school: "", major: "", degree: "", startDate: "", endDate: "", highlights: [] }
    case "project": return { id, name: "", role: "", description: "", bullets: [], link: "" }
    case "skill": return { id, category: "", items: [] }
    default: return { id, content: "" }
  }
}
```

- [ ] **Step 5: 验证**

```bash
npm run dev
```
浏览器验证：进度条颜色正确、hover 出现操作按钮、添加/复制/删除功能正常。

- [ ] **Step 6: Commit**

```bash
git add src/components/editor/section-outline.tsx
git commit -m "feat(outline): add progress bar, item count, hover actions"
```

---
### Task 3: 子条目列表增强 + 全部展开/收起

**Files:**
- Modify: `src/components/editor/section-outline.tsx`

- [ ] **Step 1: 为条目行添加日期/计数信息**

在 `ItemDraggableRow` 中新增 `meta?: string` prop，在 sublabel 位置显示：

```tsx
// ItemDraggableRow 中，在 <span className="flex-1 truncate">{label}</span> 后
{meta && (
  <span className="text-[10px] text-muted-foreground/40 truncate max-w-[100px] shrink-0">
    {meta}
  </span>
)}
```

在 SectionOutline 的 item map 中计算 meta：
```typescript
const meta = section.kind === "experience"
  ? `${(item as { startDate?: string; endDate?: string }).startDate ?? ""} - ${(item as { endDate?: string }).endDate || "至今"}`
  : section.kind === "education"
  ? `${(item as { startDate?: string; endDate?: string }).startDate ?? ""} - ${(item as { endDate?: string }).endDate || "至今"}`
  : section.kind === "project"
  ? `${(item as { bullets?: string[] }).bullets?.length ?? 0} 项要点`
  : section.kind === "skill"
  ? `${(item as { items?: string[] }).items?.filter(Boolean).length ?? 0} 项`
  : undefined
```

- [ ] **Step 2: 条目 hover 删除按钮**

在 `ItemDraggableRow` 的 button 内右侧添加：

```tsx
<button
  onClick={(e) => { e.stopPropagation(); onDelete?.() }}
  className="opacity-0 group-hover:opacity-100 size-4 rounded-sm hover:bg-destructive/20 flex items-center justify-center text-muted-foreground/30 hover:text-destructive transition-all shrink-0"
  title="删除"
>
  <X className="size-2.5" />
</button>
```

新增 `onDelete?: () => void` prop，在 SectionOutline 中传入 `onDelete={() => deleteItem(index, itemIdx)}`。

新增 `deleteItem` 函数：
```typescript
const deleteItem = (sectionIndex: number, itemIndex: number) => {
  if (!resume) return
  const section = resume.sections[sectionIndex]
  if (!('items' in section)) return
  const items = section.items.filter((_, i) => i !== itemIndex)
  const nextSections = [...resume.sections]
  nextSections[sectionIndex] = { ...section, items } as ResumeSection
  editResume({ ...resume, sections: nextSections, meta: { ...resume.meta, updatedAt: new Date().toISOString() } })
}
```

- [ ] **Step 3: 全部展开/收起按钮**

在 `ScrollArea` 内列表顶部添加：

```tsx
{/* 全部展开/收起 */}
{sectionIndices.filter((i) => hasItems(sections[i])).length >= 2 && (
  <div className="flex items-center justify-end px-3 py-1">
    <button
      onClick={() => {
        const allExpanded = sectionIndices.every(
          (i) => !hasItems(sections[i]) || expandedItems.has(i),
        )
        if (allExpanded) {
          setExpandedItems(new Set())
        } else {
          setExpandedItems(new Set(sectionIndices.filter((i) => hasItems(sections[i]))))
        }
      }}
      className="text-[10px] text-muted-foreground/40 hover:text-accent transition-colors"
    >
      {sectionIndices.every((i) => !hasItems(sections[i]) || expandedItems.has(i)) ? "全部收起" : "全部展开"}
    </button>
  </div>
)}
```

- [ ] **Step 4: 验证**

```bash
npm run dev
```
验证条目显示日期/计数信息、hover 删除按钮正常、全部展开/收起功能正常。

- [ ] **Step 5: Commit**

```bash
git add src/components/editor/section-outline.tsx
git commit -m "feat(outline): enhance item list with meta info and expand/collapse all"
```

---
### Task 4: 拖拽指示线

**Files:**
- Modify: `src/components/editor/section-outline.tsx`

- [ ] **Step 1: 在 SectionDraggableRow 渲染拖拽指示线**

在 `SectionDraggableRow` 中，添加一个状态追踪当前是否正有拖拽项悬停在此行上方/下方：

```typescript
const [dropIndicator, setDropIndicator] = useState<"top" | "bottom" | null>(null)
```

在 `useDrop` 的 hover 回调中添加：
```typescript
hover: (dragged, monitor) => {
  // ... existing midY logic ...
  if (dragged.index < index && hoverY < midY) {
    setDropIndicator(null)  // 不显示（拖拽物在上方）
    return
  }
  if (dragged.index > index && hoverY > midY) {
    setDropIndicator(null)  // 不显示（拖拽物在下方）
    return
  }
  // 将要插入在此位置
  setDropIndicator(hoverY < midY ? "top" : "bottom")
},
```

在 `useDrop` 的 collect 中添加 `isOver`：
```typescript
collect: (monitor) => ({
  isDragging: monitor.isDragging(),
  isOver: monitor.isOver(),
}),
```

在返回值中添加带指示线的渲染：
```tsx
{/* 拖拽指示线 */}
{dropIndicator === "top" && (
  <div className="absolute -top-0.5 left-6 right-2 h-0.5 bg-accent/70 rounded-full z-10" />
)}
{dropIndicator === "bottom" && (
  <div className="absolute -bottom-0.5 left-6 right-2 h-0.5 bg-accent/70 rounded-full z-10" />
)}
```

在 dragEnd 时重置指示线（react-dnd 的 `end` hook）：
```typescript
const [, drag] = useDrag({
  ...
  end: () => setDropIndicator(null),
})
```

给外层 div 添加 `relative`：
```tsx
<div ref={ref} className={cn("relative rounded-md transition-all", ...)}>
```

- [ ] **Step 2: 验证**

```bash
npm run dev
```
拖拽验证：拖拽到目标位置时出现蓝色指示线，松开后指示线消失。

- [ ] **Step 3: Commit**

```bash
git add src/components/editor/section-outline.tsx
git commit -m "feat(outline): add drop indicator line during drag"
```

---
### Task 5: BasicInfoCard 紧凑化 + AI 教练卡片优化

**Files:**
- Modify: `src/components/editor/section-outline.tsx`

- [ ] **Step 1: BasicInfoCard 紧凑化 + 健康评分微条**

重写 `BasicInfoCard`：

```tsx
function BasicInfoCard({ sections, resume }: { sections: readonly ResumeSection[]; resume: Resume | null }) {
  const basic = sections.find((s) => s.kind === "basic")
  const [collapsed, setCollapsed] = useState(false)
  if (!basic || basic.kind !== "basic") return null
  const { fields } = basic
  const hasAny = fields.name || fields.title || fields.email || fields.phone || fields.location
  if (!hasAny) return null

  const health = resume ? calculateHealthScore(resume) : 0

  return (
    <div className="border-b border-border/25 bg-background/20">
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="w-full flex items-center justify-between px-3 py-2 hover:bg-secondary/40 transition-colors"
      >
        <div className="flex items-center gap-2 min-w-0">
          {fields.name && (
            <span className="size-6 rounded-full bg-accent/10 text-accent flex items-center justify-center text-xs font-semibold shrink-0">
              {fields.name.charAt(0)}
            </span>
          )}
          <div className="min-w-0 text-left">
            {fields.name && (
              <div className="text-xs font-medium text-foreground truncate">{fields.name}</div>
            )}
            {fields.title && (
              <div className="text-[10px] text-muted-foreground truncate">{fields.title}</div>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {/* 健康评分微条 */}
          <div className="w-12 h-1.5 bg-border/20 rounded-full overflow-hidden">
            <div
              className={cn(
                "h-full rounded-full transition-all duration-500",
                health >= 80 ? "bg-emerald-400" : health >= 50 ? "bg-amber-400" : "bg-red-400",
              )}
              style={{ width: `${health}%` }}
            />
          </div>
          <ChevronRight className={cn("size-3 text-muted-foreground/30 transition-transform", collapsed && "rotate-90")} />
        </div>
      </button>
      {!collapsed && (
        <div className="px-3 pb-2 space-y-1 text-[10px] text-muted-foreground">
          {fields.email && <div className="truncate">{fields.email}</div>}
          {fields.phone && <div className="truncate">{fields.phone}</div>}
          {fields.location && <div className="truncate">{fields.location}</div>}
          {fields.links && fields.links.length > 0 && (
            <div className="flex flex-wrap gap-x-2">
              {fields.links.slice(0, 2).map((link, i) => (
                <span key={i} className="truncate max-w-[120px] text-accent/60">{link.label || link.url}</span>
              ))}
              {fields.links.length > 2 && <span className="text-muted-foreground/40">+{fields.links.length - 2}</span>}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
```

需要新增 import: `calculateHealthScore` from `@/lib/resume-scoring`。

- [ ] **Step 2: AI 教练卡片 — 新增体检按钮 + 时间显示**

在 AI coach card 中添加：

```tsx
// 在 AI 教练卡片中
const lastAuditedAt = useAIAuditStore((s) => s.lastAuditedAt)

// 时间格式化
const timeAgo = lastAuditedAt
  ? formatDistanceToNow(lastAuditedAt, { addSuffix: true, locale: zhCN })
  : null

// 在卡片描述区域添加
{lastAuditedAt && (
  <span className="block text-[10px] text-muted-foreground/40 mt-0.5">
    {timeAgo}体检
  </span>
)}
// 在底部添加"立即体检"按钮
<button
  onClick={(e) => { e.stopPropagation(); onRunAudit?.() }}
  className="mt-1.5 text-[10px] text-accent/60 hover:text-accent transition-colors"
>
  立即体检
</button>
```

需要新增 `onRunAudit?: () => void` prop 到 `SectionOutline`，但为了不修改 EditorPage，直接调用 store 方法：
```typescript
const runAudit = useAIAuditStore((s) => s.runAudit)
const runAuditHandler = () => {
  if (resume) runAudit(resume, { force: true })
}
```

补充必要 imports：
```typescript
import { formatDistanceToNow } from "date-fns"
import { zhCN } from "date-fns/locale"
```

- [ ] **Step 3: 验证**

```bash
npm run dev
```
验证 BasicInfoCard 可折叠、健康评分条显示、AI 教练卡显示体检时间。

- [ ] **Step 4: Commit**

```bash
git add src/components/editor/section-outline.tsx
git commit -m "feat(outline): compact BasicInfoCard + AI coach improvements"
```

---
### Task 6: 折叠动画优化

**Files:**
- Modify: `src/components/editor/section-outline.tsx`

- [ ] **Step 1: 提升 max-h 和缓动曲线**

修改子条目展开/折叠动画的 CSS：

```tsx
<div className={cn(
  "overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]",
  isExpanded ? "max-h-[2000px] opacity-100" : "max-h-0 opacity-0",
)}>
```

- [ ] **Step 2: 验证**

```bash
npm run dev
```
验证折叠动画更流畅。

- [ ] **Step 3: Commit**

```bash
git add src/components/editor/section-outline.tsx
git commit -m "feat(outline): improve collapse animation with better easing"
```
