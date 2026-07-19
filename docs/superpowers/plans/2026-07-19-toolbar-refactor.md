# Editor Toolbar Refactoring Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Extract the inline Toolbar from EditorPage into a standalone component with Figma/Canva-style design, remove redundancy, and add template switching.

**Architecture:** Extract `editor-toolbar.tsx` component + update EditorPage to use it + simplify LivePreview. No new state management — all data flows through existing zustand stores.

**Tech Stack:** React 19, TypeScript, Tailwind v4, shadcn/ui (Select, Tooltip, Button), Lucide icons, zustand

## Global Constraints

- All components are functional with explicit interfaces
- Use existing `cn()` utility from `@/lib/utils`
- Use shadcn UI components from `@/components/ui/` — no custom HTML elements
- Maintain `bg-background/85 backdrop-blur-md` glass effect
- Use Lucide icons, consistent size `size-3.5`
- No new dependencies

---

### Task 1: Create `src/components/editor/editor-toolbar.tsx`

**Files:**
- Create: `src/components/editor/editor-toolbar.tsx`

**Interfaces:**
- Consumes: `AIToolbarMenu` component, `Tooltip`, `Select` from shadcn, `useResumeHistoryStore` from zustand
- Produces: `EditorToolbar` component with typed props

- [ ] **Step 1: Write component with full implementation**

```tsx
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { AIToolbarMenu } from "@/components/editor/ai-toolbar-menu"
import { useResumeHistoryStore } from "@/store/resume-history-store"
import { RotateCcw, Eye, Download } from "lucide-react"
import type { Resume } from "@/types/resume"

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

export function EditorToolbar({
  currentResume,
  updateResume,
  templateId,
  onTemplateChange,
  auditIssueCount,
  onRunAudit,
  onPreview,
  onExportPDF,
  onJDMatch,
  onGenerateVersion,
  onCoach,
  onSettings,
}: EditorToolbarProps) {
  const canUndo = useResumeHistoryStore((s) => s.canUndo)
  const canRedo = useResumeHistoryStore((s) => s.canRedo)
  const undo = useResumeHistoryStore((s) => s.undo)
  const redo = useResumeHistoryStore((s) => s.redo)

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    updateResume({
      ...currentResume,
      name: e.target.value,
      meta: { ...currentResume.meta, updatedAt: new Date().toISOString() },
    })
  }

  const handleUndo = () => {
    const prev = undo()
    if (prev && currentResume) {
      updateResume(prev)
    }
  }

  const handleRedo = () => {
    const next = redo()
    if (next && currentResume) {
      updateResume(next)
    }
  }

  return (
    <div className="h-10 px-4 border-b border-border/60 bg-background/85 backdrop-blur-md flex items-center gap-1 sticky top-0 z-20">
      {/* 简历名称 */}
      <Input
        value={currentResume.name}
        onChange={handleNameChange}
        aria-label="简历名称"
        className="text-sm font-semibold w-[120px] min-w-0 sm:w-auto sm:max-w-[200px] border-transparent hover:border-border focus-visible:border-ring px-2 h-7"
      />

      <div className="mx-1.5 h-5 w-px bg-border/50 shrink-0" />

      {/* 撤销/重做 */}
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="ghost" size="icon-sm" className="h-7 w-7" onClick={handleUndo} disabled={!canUndo}>
            <RotateCcw className="size-3.5" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>撤销 (⌘Z)</TooltipContent>
      </Tooltip>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="ghost" size="icon-sm" className="h-7 w-7" onClick={handleRedo} disabled={!canRedo}>
            <RotateCcw className="size-3.5 [transform:rotateY(180deg)]" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>重做 (⇧⌘Z)</TooltipContent>
      </Tooltip>

      <div className="mx-1.5 h-5 w-px bg-border/50 shrink-0" />

      {/* 模板选择 */}
      <Select value={templateId} onValueChange={onTemplateChange}>
        <SelectTrigger className="h-7 text-xs w-[110px] lg:w-[130px]">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="classic">经典模板</SelectItem>
          <SelectItem value="modern">现代模板</SelectItem>
          <SelectItem value="minimal">简约模板</SelectItem>
        </SelectContent>
      </Select>

      <div className="mx-1.5 h-5 w-px bg-border/50 shrink-0" />

      {/* AI 工具箱 */}
      <AIToolbarMenu
        onAudit={onRunAudit}
        onJDMatch={onJDMatch ?? (() => {})}
        onGenerateVersion={onGenerateVersion ?? (() => {})}
        onCoach={onCoach ?? (() => {})}
        onSettings={onSettings ?? (() => {})}
        issueCount={auditIssueCount}
      />

      <div className="flex-1" />

      {/* 预览 */}
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="ghost" size="sm" className="h-7 px-2" onClick={onPreview}>
            <Eye className="size-3.5" />
            <span className="hidden xl:inline ml-1">预览</span>
          </Button>
        </TooltipTrigger>
        <TooltipContent>全屏预览 (⌘/)</TooltipContent>
      </Tooltip>

      {/* 导出 PDF */}
      <Button variant="default" size="sm" className="h-7" onClick={onExportPDF}>
        <Download className="size-3.5" />
        <span className="hidden sm:inline ml-1">导出 PDF</span>
      </Button>
    </div>
  )
}
```

- [ ] **Step 2: Verify file created**

Run: `ls -la src/components/editor/editor-toolbar.tsx`
Expected: file exists

- [ ] **Step 3: Commit**

```bash
git add src/components/editor/editor-toolbar.tsx
git commit -m "feat: create standalone EditorToolbar component with Figma/Canva-style design"
```

---

### Task 2: Update `EditorPage.tsx` to use EditorToolbar

**Files:**
- Modify: `src/pages/EditorPage.tsx` (replace inline Toolbar + update EditorToolbarProps call site)

**Interfaces:**
- Consumes: `EditorToolbar` from Task 1
- Removes: `SaveIndicator`, `DropdownMenu`, `Copy`, `Trash2`, `MoreHorizontal` imports

- [ ] **Step 1: Update imports**

Replace:
```tsx
import { AIToolbarMenu } from "@/components/editor/ai-toolbar-menu"
```

With:
```tsx
import { EditorToolbar } from "@/components/editor/editor-toolbar"
```

Remove unused imports:
```tsx
import { SaveIndicator } from "@/components/app/save-indicator"
// and from lucide: Copy, Trash2, MoreHorizontal
```

- [ ] **Step 2: Replace the inline Toolbar invocation**

In the EditorPage return statement, find the `<Toolbar ...>` call (around line 344) and replace with:

```tsx
      <EditorToolbar
        currentResume={currentResume}
        updateResume={updateResume}
        templateId={currentResume?.meta.templateId ?? "classic"}
        onTemplateChange={(id) => {
          setTemplateId(id)
          if (currentResume) {
            updateResume({
              ...currentResume,
              meta: { ...currentResume.meta, templateId: id },
            })
          }
        }}
        auditIssueCount={auditIssueCount}
        onRunAudit={handleRunAudit}
        onPreview={() => setPreviewSheetOpen(true)}
        onExportPDF={handlePrint}
        onJDMatch={() => setJDDialogOpen(true)}
        onGenerateVersion={() => setGenVersion(true)}
        onCoach={() => setCoachSheetOpen(true)}
        onSettings={() => navigate("/settings")}
      />
```

- [ ] **Step 3: Remove the inline Toolbar component definition**

Delete the `ToolbarProps` interface and `Toolbar` function (lines 503-657 in original, around the block starting with `// ============================================` and `// Toolbar`).

- [ ] **Step 4: Verify TypeScript**

Run: `npx tsc -b --noEmit`
Expected: No type errors

- [ ] **Step 5: Commit**

```bash
git add src/pages/EditorPage.tsx
git commit -m "refactor: replace inline Toolbar with EditorToolbar component in EditorPage"
```

---

### Task 3: Remove duplicate export button from LivePreview

**Files:**
- Modify: `src/components/editor/live-preview.tsx`

- [ ] **Step 1: Remove export PDF button and unused import**

In the template selector toolbar section of LivePreview (around line 63-70), remove the export PDF Tooltip/Button block:

Remove:
```tsx
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon-sm" onClick={onExportPDF}>
              <Download className="size-3.5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>导出 PDF</TooltipContent>
        </Tooltip>
```

Also remove `Download` from the lucide import if it's no longer used:
```tsx
import { Maximize2, Download } from "lucide-react"
```
→
```tsx
import { Maximize2 } from "lucide-react"
```

And remove `onExportPDF` from the `LivePreviewProps` interface and function signature.

- [ ] **Step 2: Verify TypeScript**

Run: `npx tsc -b --noEmit`
Expected: No type errors

- [ ] **Step 3: Run tests**

Run: `npm run test`
Expected: All tests pass

- [ ] **Step 4: Commit**

```bash
git add src/components/editor/live-preview.tsx
git commit -m "refactor: remove duplicate export PDF button from LivePreview"
```

---

### Task 4: Remove dead code from EditorPage (handleSoftDelete, unused callbacks, unused imports)

**Files:**
- Modify: `src/pages/EditorPage.tsx`

- [ ] **Step 1: Remove `handleSoftDelete` function and dead callbacks**

Delete the `handleSoftDelete` function definition (around line 289-312) and the inline `onDuplicate` callback (only used by old toolbar), since these are no longer needed in the editor.

- [ ] **Step 2: Remove unused DropdownMenu imports**

Remove:
```tsx
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
```

And remove unused lucide icons from the import:
```tsx
  Copy,
  Trash2,
  MoreHorizontal,
```

- [ ] **Step 3: Remove unused SaveIndicator import**

Remove:
```tsx
import { SaveIndicator } from "@/components/app/save-indicator"
```

- [ ] **Step 4: Verify no broken references**

Run: `npx tsc -b --noEmit`
Expected: No type errors

- [ ] **Step 5: Commit**

```bash
git add src/pages/EditorPage.tsx
git commit -m "refactor: remove unused code (handleSoftDelete, DropdownMenu, SaveIndicator imports)"
```
