# Editor UX Refinement Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Eliminate fragmented UX in the resume editor: unify scoring, add live preview, embed AI into the form, and add undo/redo with diff visualization.

**Architecture:** Four independent phases rolled out sequentially — (1) ResumeRenderer extraction + LivePreview, (2) unified scoring engine, (3) AI embedding into form, (4) undo/redo + diff. Each phase produces working, testable software.

**Tech Stack:** React 19, TypeScript, Tailwind CSS 4, shadcn/ui, Zustand, Vitest, `diff` (npm)

## Global Constraints

- All scores must derive from `resume-scoring.ts` as single source of truth
- Use shadcn/ui components (Collapsible, Badge, Progress, Button, Select, DropdownMenu, Tooltip, ScrollArea) — no reinventing
- Add `diff` package to dependencies
- Keep existing left outline drag-drop behavior intact
- `resume-history-store` lives in memory only, not persisted to IndexedDB
- Stack size limit: 50 entries for undo

---

## File Structure

```
src/
├── lib/
│   └── resume-scoring.ts          (NEW) Pure-function scoring engine
│
├── store/
│   ├── resume-history-store.ts    (NEW) Snapshot-based undo/redo
│   └── resume-store.ts            (MODIFY) Hook history store into updateResume
│
├── components/
│   ├── editor/
│   │   ├── live-preview.tsx        (NEW) Right-panel live preview
│   │   ├── section-ai-card.tsx     (NEW) Per-section collapsible AI card
│   │   ├── ai-toolbar-menu.tsx     (NEW) Unified AI dropdown menu
│   │   ├── SectionWrapper.tsx      (MODIFY) Add SectionAICard slot
│   │   ├── EditorForm.tsx          (MODIFY) AuditSummaryBanner uses new scoring
│   │   ├── section-outline.tsx     (MODIFY) Completion/hint from new scoring
│   │   ├── section-ai-suggestions.tsx (MODIFY) Data source to new scoring
│   │   ├── textarea-with-ai.tsx    (MODIFY) DiffView before accept
│   │   └── section-completion.ts   (MODIFY → REMOVE) Forward to new scoring
│   ├── template/
│   │   └── TemplatePreview.tsx     (MODIFY) Extract ResumeRenderer
│   └── app/
│       ├── diff-view.tsx           (NEW) Inline/side-by-side text diff
│       ├── unified-score-ring.tsx  (NEW) Replace HealthScore
│       └── health-score.tsx        (MODIFY) Simplify to wrapper
│
├── pages/
│   └── EditorPage.tsx             (MODIFY) 3-col layout, AI menu, undo/redo buttons
│
└── (deleted)
    ├── components/editor/ai-copilot-sidebar.tsx
    ├── store/ai-activity-store.ts
    └── components/editor/ai-audit-rules.ts
```

---

### Task 1: Extract ResumeRenderer from TemplatePreview

**Files:**
- Modify: `src/components/template/TemplatePreview.tsx`
- Create: none (render logic stays in same file, just refactored)

**Interfaces:**
- Produces: New `ResumeRenderer` component exported from `TemplatePreview.tsx`

```typescript
// New export
export function ResumeRenderer({
  resume,
  templateId,
  activeSectionIndex,
}: {
  resume: Resume
  templateId: string
  activeSectionIndex?: number
}): React.ReactNode
```

- [ ] **Step 1: Read current TemplatePreview.tsx**

Read the full file to understand current structure.

- [ ] **Step 2: Extract rendering logic into `ResumeRenderer`**

Identify the JSX that renders the resume template (inside `TemplatePreview`, there's switching logic for `ClassicTemplate | ModernTemplate | MinimalTemplate` based on `templateId`). Extract this into a standalone `ResumeRenderer` function component.

The `ResumeRenderer` should:
- Accept `resume`, `templateId`, and `activeSectionIndex` props
- Render the appropriate template component
- When `activeSectionIndex` is provided, add a `data-section-index` attribute to each rendered section for scroll-targeting
- NOT contain any `react-to-print` ref, print button, or template selector UI

```tsx
export function ResumeRenderer({
  resume,
  templateId,
  activeSectionIndex,
}: {
  resume: Resume
  templateId: string
  activeSectionIndex?: number
}) {
  const commonProps = { resume }
  return (
    <div className="resume-renderer">
      {templateId === "classic" && <ClassicTemplate {...commonProps} />}
      {templateId === "modern" && <ModernTemplate {...commonProps} />}
      {templateId === "minimal" && <MinimalTemplate {...commonProps} />}
    </div>
  )
}
```

- [ ] **Step 3: Refactor TemplatePreview to use ResumeRenderer**

Update `TemplatePreview` internally:

```tsx
export const TemplatePreview = forwardRef<HTMLDivElement, TemplatePreviewProps>(
  (props, ref) => {
    // ...existing template selector, print button logic...
    return (
      <div>
        {/* template selector UI stays */}
        <div ref={ref}>
          <ResumeRenderer resume={props.resume} templateId={props.templateId} />
        </div>
        {/* print button stays */}
      </div>
    )
  },
)
```

- [ ] **Step 4: Verify existing tests still pass**

```bash
npm test -- --run
```

- [ ] **Step 5: Commit**

```bash
git add src/components/template/TemplatePreview.tsx
git commit -m "refactor(template): extract ResumeRenderer from TemplatePreview"
```

---

### Task 2: Create unified scoring engine

**Files:**
- Create: `src/lib/resume-scoring.ts`
- Create: `src/lib/resume-scoring.test.ts`

**Interfaces:**
- Produces:
```typescript
function scoreResume(resume: Resume): ScoredResume
function getSectionCompletion(resume: Resume, sectionIndex: number): number
function getSectionHint(resume: Resume, sectionIndex: number): string
function calculateHealthScore(resume: Resume): number
function calculateHealthBreakdown(resume: Resume): HealthBreakdown
function getAuditIssues(resume: Resume): ScoredIssue[]
```

- [ ] **Step 1: Create `resume-scoring.ts` with types**

```typescript
type Dimension = "completeness" | "quality" | "quantification" | "keywords"

interface ScoredIssue {
  id: string
  sectionIndex: number
  type: "critical" | "improve" | "info"
  title: string
  description: string
  impact: number
  actionType: "ai-rewrite" | "ai-draft" | "ai-chat" | "scroll" | "manual"
  target?: { itemIndex?: number; bulletIndex?: number; field?: string }
}

interface SectionScore {
  sectionIndex: number
  completion: number
  issues: ScoredIssue[]
}

interface ScoredResume {
  perSection: SectionScore[]
  overall: {
    score: number
    dimensions: Record<Dimension, { score: number; maxScore: number }>
  }
  allIssues: ScoredIssue[]
}
```

- [ ] **Step 2: Implement `scoreResume` with the full rules table**

Each rule's `test` function ports logic from one of three existing files. Port the exact logic, preserving behavior. Here are all 20 rules as concrete implementations:

```typescript
// ─── Port from section-completion.ts + health-score.tsx completeness block ───

// basic-name: name is not empty → score 0/3, issue if missing
test(r) {
  const f = r.sections.find(s => s.kind === "basic")
  const name = f?.kind === "basic" ? f.fields.name?.trim() : ""
  const score = name ? 3 : 0
  return {
    score,
    issues: score < 3 ? [{ id: "basic-name", sectionIndex: r.sections.indexOf(f!), type: "critical" as const, title: "缺少姓名", description: "简历首先要告诉 HR 你是谁。", impact: 3, actionType: "scroll" as const, target: { field: "name" } }] : [],
  }
}

// basic-title: title not empty → 0/3
// basic-email: email not empty + format check → 0/3 + format issue if invalid
// basic-phone: phone not empty → 0/3
// basic-summary: summary length ≥30 → 0/3, length >200 → info issue

// exp-count: experience items ≥1 → 0/5
// edu-count: education items ≥1 → 0/2
// skill-count: total skill entries ≥5 → 0/3

// ─── Port from health-score.tsx quality block ───

// bullet-avg-len: average bullet length 20-80 → score 0-5
// strong-verb-ratio: ratio ≥70% → 0-7, ≥40% → 0-6, ≥20% → 0-3
// total-bullets: exp+proj bullets ≥6 → 0-5
// weak-verb-penalty: any bullet starts with "做了/搞了/参与" → issue per bullet
// summary-length: 30-200 chars → 0-4, too short/long → issues

// ─── Port from health-score.tsx quantification block ───

// digit-ratio: ratio of bullets containing digits → 0-12 (≥60%→12, ≥40%→8, ≥20%→4)
// digit-absolute: ≥5 quantified bullets → 0-5
// per-section-digit: every exp/proj section has at least one quantified bullet → 0-8

// ─── Port from health-score.tsx keywords block + ai-audit-rules.ts keywordDensity ───

// tech-keyword-count: unique TECH_KEYWORDS hits → 0-10 (≥8→10, ≥5→6, ≥3→3)
// skill-total: total skill items ≥8 → 0-5
// skill-category: distinct skill categories ≥3 → 0-5
// summary-word-count: summary ≥50 chars → 0-5
```

For each rule's issue generation, port from `ai-audit-rules.ts`'s `AuditIssue` format to the new `ScoredIssue` format (same fields, new type name). Copy the exact Chinese text for titles and descriptions.

`scoreResume` iterates all rules, groups results by section, and computes aggregates:

```typescript
export function scoreResume(resume: Resume): ScoredResume {
  const perSectionMap = new Map<number, { score: number; maxScore: number; issues: ScoredIssue[] }>()
  const dimensionScores: Record<Dimension, { score: number; maxScore: number }> = {
    completeness: { score: 0, maxScore: 25 },
    quality: { score: 0, maxScore: 25 },
    quantification: { score: 0, maxScore: 25 },
    keywords: { score: 0, maxScore: 25 },
  }
  const allIssues: ScoredIssue[] = []

  for (const rule of RULES) {
    const result = rule.test(resume)
    dimensionScores[rule.dimension].score += result.score
    if (result.issues.length > 0) {
      allIssues.push(...result.issues)
      for (const issue of result.issues) {
        const sec = perSectionMap.get(issue.sectionIndex) ?? { score: 0, maxScore: 0, issues: [] }
        sec.score += result.score
        sec.maxScore += rule.maxScore
        sec.issues.push(issue)
        perSectionMap.set(issue.sectionIndex, sec)
      }
    }
  }

  return {
    perSection: Array.from(perSectionMap.entries()).map(([sectionIndex, data]) => ({
      sectionIndex,
      completion: data.maxScore > 0 ? Math.round((data.score / data.maxScore) * 100) : 0,
      issues: data.issues,
    })),
    overall: {
      score: Math.min(100, Object.values(dimensionScores).reduce((s, d) => s + d.score, 0)),
      dimensions: dimensionScores,
    },
    allIssues: allIssues.sort((a, b) => b.impact - a.impact),
  }
}
```

- [ ] **Step 3: Write tests for `scoreResume`**

Write test data with known properties and assert:

```typescript
import { describe, it, expect } from "vitest"
import { scoreResume } from "./resume-scoring"
import { createMockResume } from "@/test-utils"  // or inline

describe("scoreResume", () => {
  it("returns 0 for an empty resume with no sections", () => {
    const result = scoreResume({ sections: [], ... })
    expect(result.overall.score).toBe(0)
  })

  it("increases completeness score when basic fields are filled", () => {
    const resume = createMockResume({
      sections: [{ kind: "basic", fields: { name: "Alice", title: "Engineer", email: "a@b.com", phone: "123", summary: "A".repeat(31) } }]
    })
    const result = scoreResume(resume)
    expect(result.overall.dimensions.completeness.score).toBeGreaterThan(0)
  })

  it("generates issues for empty work experience", () => {
    // ...
  })

  it("all convenience functions match scoreResume output", () => {
    const resume = createMockResume()
    const scored = scoreResume(resume)
    expect(getSectionCompletion(resume, 0)).toBe(scored.perSection[0].completion)
    expect(calculateHealthScore(resume)).toBe(scored.overall.score)
    expect(getAuditIssues(resume)).toEqual(scored.allIssues)
  })
})
```

- [ ] **Step 4: Run tests to verify**

```bash
npx vitest run src/lib/resume-scoring.test.ts
```

Expected: All tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/lib/resume-scoring.ts src/lib/resume-scoring.test.ts
git commit -m "feat(core): add unified scoring engine"
```

---

### Task 3: Create LivePreview component

**Files:**
- Create: `src/components/editor/live-preview.tsx`
- Modify: `src/pages/EditorPage.tsx` (layout change only, no AI removal yet)

**Interfaces:**
- Consumes: `ResumeRenderer` from Task 1
- Produces:
```typescript
interface LivePreviewProps {
  resume: Resume
  templateId: string
  activeSectionIndex?: number
  onTemplateChange: (id: string) => void
  onFullscreen: () => void
}
```

- [ ] **Step 1: Create `live-preview.tsx`**

```tsx
import { useCallback } from "react"
import { ResumeRenderer } from "@/components/template/TemplatePreview"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { Maximize2, Download } from "lucide-react"
import type { Resume } from "@/types/resume"

interface LivePreviewProps {
  resume: Resume | null
  templateId: string
  activeSectionIndex?: number
  onTemplateChange: (id: string) => void
  onFullscreen: () => void
  onExportPDF: () => void
}

export function LivePreview({
  resume,
  templateId,
  activeSectionIndex,
  onTemplateChange,
  onFullscreen,
  onExportPDF,
}: LivePreviewProps) {
  if (!resume) {
    return (
      <div className="h-full flex items-center justify-center text-muted-foreground text-sm">
        暂无简历数据
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col">
      {/* Toolbar */}
      <div className="flex items-center gap-2 px-3 py-2 border-b border-border/60 shrink-0">
        <Select value={templateId} onValueChange={onTemplateChange}>
          <SelectTrigger className="h-7 text-xs w-[130px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="classic">经典模板</SelectItem>
            <SelectItem value="modern">现代模板</SelectItem>
            <SelectItem value="minimal">简约模板</SelectItem>
          </SelectContent>
        </Select>
        <div className="flex-1" />
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon-sm" onClick={onFullscreen}>
              <Maximize2 className="size-3.5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>全屏预览</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon-sm" onClick={onExportPDF}>
              <Download className="size-3.5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>导出 PDF</TooltipContent>
        </Tooltip>
      </div>

      {/* Preview */}
      <ScrollArea className="flex-1 bg-white">
        <div className="mx-auto" style={{ width: "210mm" }}>
          <ResumeRenderer
            resume={resume}
            templateId={templateId}
            activeSectionIndex={activeSectionIndex}
          />
        </div>
      </ScrollArea>
    </div>
  )
}
```

- [ ] **Step 2: Modify EditorPage layout**

In `EditorPage.tsx`, change the grid layout and replace right aside content:

```tsx
// Line 382 — change grid classes
<div
  className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[1fr_1fr] xl:grid-cols-[260px_1fr_1fr]"
>
```

Replace the right aside (currently `AICopilotSidebar`) with `LivePreview`:

```tsx
{/* 右侧: 实时预览 (lg+ 显示) */}
<aside className="hidden lg:flex flex-col min-h-0 overflow-hidden border-l border-border/60">
  <LivePreview
    resume={currentResume}
    templateId={currentResume?.meta.templateId ?? "classic"}
    activeSectionIndex={activeSectionIndex}
    onTemplateChange={(id) => {
      setTemplateId(id)
      if (currentResume) {
        updateResume({
          ...currentResume,
          meta: { ...currentResume.meta, templateId: id },
        })
      }
    }}
    onFullscreen={() => setPreviewSheetOpen(true)}
    onExportPDF={handlePrint}
  />
</aside>
```

Add `activeSectionIndex` state to `EditorPage`:

```tsx
const [activeSectionIndex, setActiveSectionIndex] = useState<number | undefined>()
```

- [ ] **Step 3: Verify build**

```bash
npx tsc --noEmit
```

Expected: No type errors.

- [ ] **Step 4: Commit**

```bash
git add src/components/editor/live-preview.tsx src/pages/EditorPage.tsx
git commit -m "feat(editor): add live preview panel replacing right sidebar"
```

---

### Task 4: Migrate scoring consumers

**Files:**
- Modify: `src/components/editor/section-completion.ts` → forwarding
- Modify: `src/components/app/health-score.tsx` → remove calculate*, keep HealthScore UI
- Modify: `src/components/editor/section-outline.tsx` → use new scoring
- Modify: `src/components/editor/EditorForm.tsx` → use new scoring for AuditSummaryBanner
- Modify: `src/components/editor/SectionWrapper.tsx` → use new scoring
- Modify: `src/store/ai-audit-store.ts` → use new scoring
- Modify: `src/components/editor/section-ai-suggestions.tsx` → use new types
- Delete: `src/components/editor/ai-audit-rules.ts`
- Delete: `src/components/editor/ai-audit-rules.test.ts`
- Keep: `src/components/editor/section-completion.test.ts` → update to test new engine

**Interfaces:**
- Consumes: all exports from `resume-scoring.ts`

- [ ] **Step 1: Rewrite `section-completion.ts` as forwarding wrapper**

```typescript
// section-completion.ts — now just a forwarding layer
import { scoreResume, getSectionCompletion, getSectionHint } from "@/lib/resume-scoring"
export { getSectionCompletion, getSectionHint }
```

- [ ] **Step 2: Update `section-completion.test.ts`**

Change test imports to test `resume-scoring.ts` directly:

```typescript
// section-completion.test.ts
import { describe, it, expect } from "vitest"
import { scoreResume, getSectionCompletion, getSectionHint } from "@/lib/resume-scoring"
```

Add a test confirming the convenience functions match the full `scoreResume` output:

```typescript
it("getSectionCompletion matches scoreResume perSection data", () => {
  const resume = fullResume()
  const scored = scoreResume(resume)
  resume.sections.forEach((_, i) => {
    expect(getSectionCompletion(resume, i)).toBe(scored.perSection[i].completion)
  })
})
```

- [ ] **Step 3: Remove `ai-audit-rules.ts` and `ai-audit-rules.test.ts`**

Delete both files. Update `ai-audit-store.ts` imports:

```typescript
// ai-audit-store.ts — change imports
import { getAuditIssues, getTotalImpact, type ScoredIssue } from "@/lib/resume-scoring"
```

The store's internal logic (debounce, dismissed set, force/silent modes) stays the same — only the import source changes.

- [ ] **Step 4: Update `health-score.tsx`**

Remove `calculateHealthScore` and `calculateHealthBreakdown` functions. Export them from `resume-scoring.ts` instead. Keep the `HealthScore` UI component as a simple wrapper around the `UnifiedScoreRing` (which will be created in Task 7).

For now, keep the `HealthScore` component as-is but import calculation functions from the new location:

```typescript
// health-score.tsx
import { calculateHealthScore, calculateHealthBreakdown } from "@/lib/resume-scoring"
import type { HealthBreakdown } from "@/lib/resume-scoring"
// Keep the UI component as-is for now
```

- [ ] **Step 5: Update `section-outline.tsx` imports**

Change:
```typescript
import { getSectionCompletion, getSectionHint } from "@/components/editor/section-completion"
```
To:
```typescript
import { getSectionCompletion, getSectionHint } from "@/lib/resume-scoring"
```

- [ ] **Step 6: Update `EditorForm.tsx` imports**

The `AuditSummaryBanner` currently gets `issues` from `useAIAuditStore`. Keep that — the store now sources from `resume-scoring.ts`. No import change needed in EditorForm.

- [ ] **Step 7: Update `SectionWrapper.tsx`**

Currently receives `completion` and `hint` as props from `EditorForm`. Keep that contract — `EditorForm` now uses `getSectionCompletion` from `resume-scoring.ts`. No change to `SectionWrapper` props.

- [ ] **Step 8: Update `section-ai-suggestions.tsx`**

Change `AuditIssue` type reference:

```typescript
import type { ScoredIssue } from "@/lib/resume-scoring"
// Replace all `AuditIssue` with `ScoredIssue` in this file
```

- [ ] **Step 9: Run tests**

```bash
npx vitest run
```

Expected: All existing tests still pass (imports updated correctly, scoring behavior preserved).

- [ ] **Step 10: Commit**

```bash
git add src/lib/resume-scoring.ts src/components/editor/section-completion.ts src/components/editor/ai-audit-rules.ts src/components/editor/ai-audit-rules.test.ts src/components/app/health-score.tsx src/components/editor/section-outline.tsx src/store/ai-audit-store.ts src/components/editor/section-ai-suggestions.tsx
git rm src/components/editor/ai-audit-rules.ts src/components/editor/ai-audit-rules.test.ts
git commit -m "refactor(scoring): migrate all consumers to unified scoring engine"
```

---

### Task 5: Create SectionAICard and AIToolbarMenu, wire into form

**Files:**
- Create: `src/components/editor/section-ai-card.tsx`
- Create: `src/components/editor/ai-toolbar-menu.tsx`
- Modify: `src/components/editor/SectionWrapper.tsx`
- Modify: `src/pages/EditorPage.tsx` (add AI menu, remove AI Copilot sidebar)
- Delete: `src/components/editor/ai-copilot-sidebar.tsx`

**Interfaces:**
- Consumes: `ScoredIssue`, `scoreResume` from scoring engine, `useAIAuditStore`

- [ ] **Step 1: Create `section-ai-card.tsx`**

```tsx
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Sparkles, ChevronDown } from "lucide-react"
import { cn } from "@/lib/utils"
import type { ScoredIssue } from "@/lib/resume-scoring"

interface SectionAICardProps {
  sectionIndex: number
  issues: ScoredIssue[]
  totalImpact: number
  onJumpToIssue: (issue: ScoredIssue) => void
}

export function SectionAICard({ sectionIndex, issues, totalImpact, onJumpToIssue }: SectionAICardProps) {
  if (issues.length === 0) return null

  return (
    <Collapsible className="mt-2 rounded-lg border border-accent/20 bg-accent/3">
      <CollapsibleTrigger className="flex items-center gap-2 w-full px-3 py-2 text-xs text-left">
        <Sparkles className="size-3 text-accent shrink-0" />
        <span className="font-medium text-foreground/80 flex-1">
          {issues.length} 条优化建议
        </span>
        <span className="text-muted-foreground/60">+{totalImpact} 分</span>
        <ChevronDown className="size-3 text-muted-foreground/40 transition-transform ui-open:rotate-180" />
      </CollapsibleTrigger>
      <CollapsibleContent className="px-3 pb-2 space-y-1.5">
        {issues.map((issue) => (
          <div
            key={issue.id}
            className="flex items-start gap-2 rounded-md px-2 py-1.5 text-xs hover:bg-accent/5"
          >
            <Badge
              variant={issue.type === "critical" ? "destructive" : issue.type === "improve" ? "default" : "secondary"}
              className="shrink-0 mt-0.5 text-[10px] px-1 py-0"
            >
              {issue.type === "critical" ? "重要" : issue.type === "improve" ? "建议" : "提示"}
            </Badge>
            <div className="flex-1 min-w-0">
              <div className="font-medium text-foreground/80">{issue.title}</div>
              <div className="text-muted-foreground/70 mt-0.5">{issue.description}</div>
            </div>
            <Button
              variant="ghost"
              size="xs"
              className="shrink-0 h-6 text-[11px]"
              onClick={() => onJumpToIssue(issue)}
            >
              {issue.actionType === "scroll" ? "去填写" : issue.actionType === "ai-rewrite" ? "AI 改写" : issue.actionType === "ai-draft" ? "AI 起草" : "查看"}
            </Button>
          </div>
        ))}
      </CollapsibleContent>
    </Collapsible>
  )
}
```

- [ ] **Step 2: Create `ai-toolbar-menu.tsx`**

```tsx
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"
import { Sparkles, Search, FileEdit, MessageSquare, Settings } from "lucide-react"

interface AIToolbarMenuProps {
  onAudit: () => void
  onJDMatch: () => void
  onGenerateVersion: () => void
  onCoach: () => void
  onSettings: () => void
  issueCount: number
}

export function AIToolbarMenu({ onAudit, onJDMatch, onGenerateVersion, onCoach, onSettings, issueCount }: AIToolbarMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className="h-8 relative">
          <Sparkles className="size-3.5" />
          <span className="hidden md:inline ml-1">AI 工具箱</span>
          {issueCount > 0 && (
            <span className="ml-1 size-4 rounded-full bg-accent text-accent-foreground text-[9px] font-bold flex items-center justify-center">
              {issueCount > 9 ? "9+" : issueCount}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuGroup>
          <DropdownMenuItem onClick={onAudit}>
            <Search className="size-3.5 mr-2" />
            全面体检
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onJDMatch}>
            <FileEdit className="size-3.5 mr-2" />
            JD 匹配分析
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onGenerateVersion}>
            <Sparkles className="size-3.5 mr-2" />
            生成定制版本
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onCoach}>
            <MessageSquare className="size-3.5 mr-2" />
            AI 教练对话
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuGroup>
          <DropdownMenuItem onClick={onSettings}>
            <Settings className="size-3.5 mr-2" />
            AI 设置
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
```

- [ ] **Step 3: Integrate SectionAICard into SectionWrapper**

In `SectionWrapper.tsx`, add a slot at the bottom:

```tsx
// SectionWrapper.tsx — add after children
{aiIssues && aiIssues.length > 0 && (
  <SectionAICard
    sectionIndex={sectionIndex}
    issues={aiIssues}
    totalImpact={aiIssues.reduce((s, i) => s + i.impact, 0)}
    onJumpToIssue={(issue) => {
      if (issue.target?.itemIndex !== undefined) {
        jumpToItem(sectionIndex, issue.target.itemIndex)
      } else {
        jumpToSection(sectionIndex)
      }
    }}
  />
)}
```

Update `SectionWrapper` props to include `aiIssues`:

```typescript
interface SectionWrapperProps {
  // ...existing props...
  aiIssues?: ScoredIssue[]
}
```

- [ ] **Step 4: Update EditorPage — replace toolbox + remove AICopilotSidebar**

In `EditorPage.tsx`:
- Replace the "体检" button in `Toolbar` with `AIToolbarMenu`
- Remove the `AICopilotSidebar` import and its usage
- Keep the `aiSheetOpen` state for backward compat on mobile (or remove it — mobile AI coach access goes through the toolbar AI menu)

Pass the required callbacks to `AIToolbarMenu`:

```tsx
<AIToolbarMenu
  onAudit={handleRunAudit}
  onJDMatch={() => setJDDialogOpen(true)}
  onGenerateVersion={() => setGenVersion(true)}
  onCoach={() => setCoachSheetOpen(true)}
  onSettings={() => navigate("/settings")}
  issueCount={auditIssueCount}
/>
```

Remove the `aiSheetOpen` mobile sheet and `AICopilotSidebar` imports.

- [ ] **Step 5: Delete `ai-copilot-sidebar.tsx`**

```bash
git rm src/components/editor/ai-copilot-sidebar.tsx
```

- [ ] **Step 6: Verify build**

```bash
npx tsc --noEmit
```

Expected: No type errors.

- [ ] **Step 7: Run tests**

```bash
npx vitest run
```

Expected: All tests pass.

- [ ] **Step 8: Commit**

```bash
git add src/components/editor/section-ai-card.tsx src/components/editor/ai-toolbar-menu.tsx src/components/editor/SectionWrapper.tsx src/pages/EditorPage.tsx
git rm src/components/editor/ai-copilot-sidebar.tsx
git commit -m "feat(editor): add SectionAICard and AIToolbarMenu, remove AI Copilot sidebar"
```

---

### Task 6: Create DiffView + enhance textarea-with-ai

**Files:**
- Create: `src/components/app/diff-view.tsx`
- Modify: `src/components/editor/textarea-with-ai.tsx`
- Modify: `package.json` (add `diff` dependency)

- [ ] **Step 1: Install `diff` package**

```bash
npm install diff
npm install -D @types/diff
```

- [ ] **Step 2: Create `diff-view.tsx`**

```tsx
import { useMemo } from "react"
import { diffWords } from "diff"
import { ScrollArea } from "@/components/ui/scroll-area"
import { cn } from "@/lib/utils"

interface DiffViewProps {
  oldText: string
  newText: string
  mode?: "inline" | "side-by-side"
  className?: string
}

export function DiffView({ oldText, newText, mode = "inline", className }: DiffViewProps) {
  const changes = useMemo(() => diffWords(oldText, newText), [oldText, newText])

  if (mode === "side-by-side") {
    return (
      <div className={cn("grid grid-cols-2 gap-2", className)}>
        <div className="rounded-md bg-destructive/5 p-3 text-sm leading-relaxed">
          <div className="text-[10px] font-semibold text-destructive/70 uppercase tracking-wider mb-2">原文</div>
          {changes.map((part, i) => (
            <span
              key={i}
              className={cn(
                part.removed && "bg-destructive/15 text-destructive line-through",
                !part.added && !part.removed && "text-foreground/60",
              )}
            >
              {part.value}
            </span>
          ))}
        </div>
        <div className="rounded-md bg-success/5 p-3 text-sm leading-relaxed">
          <div className="text-[10px] font-semibold text-success/70 uppercase tracking-wider mb-2">修改后</div>
          {changes.map((part, i) => (
            <span
              key={i}
              className={cn(
                part.added && "bg-success/15 text-success",
                !part.added && !part.removed && "text-foreground/60",
              )}
            >
              {part.value}
            </span>
          ))}
        </div>
      </div>
    )
  }

  // inline mode
  return (
    <ScrollArea className={cn("max-h-[200px] rounded-md bg-muted/30 p-3 text-sm leading-relaxed", className)}>
      {changes.map((part, i) => (
        <span
          key={i}
          className={cn(
            part.added && "bg-success/20 text-success font-medium",
            part.removed && "bg-destructive/15 text-destructive line-through",
          )}
        >
          {part.value}
        </span>
      ))}
    </ScrollArea>
  )
}
```

- [ ] **Step 3: Read current `textarea-with-ai.tsx`**

Read the file to understand its current flow.

- [ ] **Step 4: Modify `textarea-with-ai.tsx` to show DiffView before applying**

After AI returns a result, show `DiffView` in a popover/dialog instead of directly applying:

```tsx
// Inside textarea-with-ai.tsx — after AI response received
// Instead of directly calling onApply(rewrittenText):
setShowDiff(true)
setDiffData({ oldText: currentValue, newText: rewrittenText })
```

Add a UI overlay (Popover or inline) with the DiffView and accept/reject buttons:

```tsx
{diffData && (
  <div className="mt-2 rounded-lg border border-border bg-background p-3 shadow-lg">
    <DiffView oldText={diffData.oldText} newText={diffData.newText} />
    <div className="flex justify-end gap-2 mt-2">
      <Button size="xs" variant="ghost" onClick={() => setDiffData(null)}>
        拒绝
      </Button>
      <Button size="xs" onClick={() => {
        onApply(diffData.newText)
        setDiffData(null)
      }}>
        接受
      </Button>
    </div>
  </div>
)}
```

- [ ] **Step 5: Verify build**

```bash
npx tsc --noEmit
```

- [ ] **Step 6: Run tests**

```bash
npx vitest run
```

- [ ] **Step 7: Commit**

```bash
git add src/components/app/diff-view.tsx src/components/editor/textarea-with-ai.tsx package.json
git commit -m "feat(editor): add DiffView component, enhance AI rewrite with diff preview"
```

---

### Task 7: Create UnifiedScoreRing

**Files:**
- Create: `src/components/app/unified-score-ring.tsx`
- Modify: `src/components/app/health-score.tsx` (simplify to wrapper)

- [ ] **Step 1: Create `unified-score-ring.tsx`**

```tsx
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { Progress } from "@/components/ui/progress"
import { cn } from "@/lib/utils"

interface UnifiedScoreRingProps {
  score: number
  size?: "sm" | "md" | "lg"
  showLabel?: boolean
  variant?: "ring" | "solid"
  breakdown?: Array<{ label: string; score: number; maxScore: number }>
  className?: string
}

const DIMS = {
  sm: { box: 36, stroke: 3, font: "text-[11px]" },
  md: { box: 56, stroke: 4, font: "text-base" },
  lg: { box: 80, stroke: 5, font: "text-xl" },
} as const

const COLOR =
  (s: number) => s >= 80 ? "stroke-success text-success" : s >= 50 ? "stroke-accent text-accent" : "stroke-muted-foreground/40 text-muted-foreground/60"

export function UnifiedScoreRing({
  score,
  size = "md",
  showLabel = true,
  variant = "ring",
  breakdown,
  className,
}: UnifiedScoreRingProps) {
  const dim = DIMS[size]
  const r = (dim.box - dim.stroke) / 2
  const c = 2 * Math.PI * r
  const offset = c - (Math.max(0, Math.min(100, score)) / 100) * c
  const colorClass = COLOR(score)
  const label = score >= 80 ? "出色" : score >= 50 ? "不错" : score > 0 ? "待完善" : "空"

  const ring = (
    <div className={cn("inline-flex items-center gap-2", className)}>
      <div className="relative" style={{ width: dim.box, height: dim.box }}>
        <svg width={dim.box} height={dim.box} className="-rotate-90">
          <circle cx={dim.box / 2} cy={dim.box / 2} r={r} fill="none" className="stroke-muted/60" strokeWidth={dim.stroke} />
          <circle
            cx={dim.box / 2} cy={dim.box / 2} r={r} fill="none"
            className={cn(colorClass, "transition-all duration-700 ease-out")}
            strokeWidth={dim.stroke} strokeDasharray={c} strokeDashoffset={offset} strokeLinecap="round"
          />
        </svg>
        <div className={cn("absolute inset-0 flex items-center justify-center font-mono font-semibold tabular-nums", dim.font)}>
          {score}
        </div>
      </div>
      {showLabel && (
        <div className="flex flex-col leading-tight">
          <span className="text-[10px] text-muted-foreground uppercase tracking-wider">健康度</span>
          <span className="text-sm font-medium">{label}</span>
        </div>
      )}
    </div>
  )

  if (!breakdown || breakdown.length === 0) return ring

  return (
    <Tooltip>
      <TooltipTrigger asChild>{ring}</TooltipTrigger>
      <TooltipContent side="left" className="w-52 p-3 space-y-2">
        <div className="text-xs font-semibold text-foreground/80">评分详情</div>
        {breakdown.map((b) => (
          <div key={b.label} className="space-y-0.5">
            <div className="flex justify-between text-[11px]">
              <span className="text-muted-foreground">{b.label}</span>
              <span className={cn("font-mono tabular-nums", COLOR((b.score / b.maxScore) * 100))}>
                {b.score}/{b.maxScore}
              </span>
            </div>
            <Progress value={(b.score / b.maxScore) * 100} className="h-1" />
          </div>
        ))}
      </TooltipContent>
    </Tooltip>
  )
}
```

- [ ] **Step 2: Simplify `health-score.tsx` to wrapper**

```tsx
// health-score.tsx — simplified wrapper
import { UnifiedScoreRing } from "@/components/app/unified-score-ring"
import { calculateHealthBreakdown } from "@/lib/resume-scoring"
import type { Resume } from "@/types/resume"

export function calculateHealthScore(resume: Resume | null): number {
  if (!resume) return 0
  return calculateHealthBreakdown(resume).total
}

export function calculateHealthBreakdown(resume: Resume) {
  // Re-export from scoring engine
}

export function HealthScore(props: { score: number; size?: "sm" | "md" | "lg"; showLabel?: boolean; className?: string; variant?: "ring" | "solid" }) {
  return <UnifiedScoreRing {...props} />
}
```

- [ ] **Step 3: Verify build**

```bash
npx tsc --noEmit
```

- [ ] **Step 4: Run tests**

```bash
npx vitest run
```

- [ ] **Step 5: Commit**

```bash
git add src/components/app/unified-score-ring.tsx src/components/app/health-score.tsx
git commit -m "feat(ui): add UnifiedScoreRing component, simplify HealthScore to wrapper"
```

---

### Task 8: Create resume-history-store + undo/redo integration

**Files:**
- Create: `src/store/resume-history-store.ts`
- Create: `src/store/resume-history-store.test.ts`
- Modify: `src/store/resume-store.ts` (hook pushSnapshot)
- Modify: `src/pages/EditorPage.tsx` (undo/redo buttons + shortcuts)
- Delete: `src/store/ai-activity-store.ts`

- [ ] **Step 1: Create `resume-history-store.ts`**

```typescript
import { create } from "zustand"
import type { Resume } from "@/types/resume"

interface ResumeSnapshot {
  id: string
  resume: Resume
  label: string
  timestamp: number
  oldText?: string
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
  lastSnapshot: () => ResumeSnapshot | null
}

const MAX_STACK = 50
const DEBOUNCE_MS = 3000

export const useResumeHistoryStore = create<ResumeHistoryState>((set, get) => {
  let lastPushTime = 0
  let lastLabel = ""

  return {
    undoStack: [],
    redoStack: [],

    pushSnapshot: (resume, label, opts) => {
      if (!resume) return

      // Debounce: same label within 3s = skip (continuous typing)
      const now = Date.now()
      if (label === lastLabel && now - lastPushTime < DEBOUNCE_MS) return
      lastPushTime = now
      lastLabel = label

      set((s) => {
        const snapshot: ResumeSnapshot = {
          id: crypto.randomUUID(),
          resume: JSON.parse(JSON.stringify(resume)),
          label,
          timestamp: now,
          ...opts,
        }
        return {
          undoStack: [snapshot, ...s.undoStack].slice(0, MAX_STACK),
          redoStack: [], // new action clears redo
        }
      })
    },

    undo: () => {
      const { undoStack, redoStack } = get()
      if (undoStack.length === 0) return null

      const [current, ...rest] = undoStack
      set({
        undoStack: rest,
        redoStack: [current, ...redoStack],
      })
      return current.resume
    },

    redo: () => {
      const { undoStack, redoStack } = get()
      if (redoStack.length === 0) return null

      const [next, ...rest] = redoStack
      set({
        redoStack: rest,
        undoStack: [next, ...undoStack],
      })
      return next.resume
    },

    get canUndo() {
      return get().undoStack.length > 0
    },

    get canRedo() {
      return get().redoStack.length > 0
    },

    lastSnapshot: () => {
      return get().undoStack[0] ?? null
    },
  }
})
```

- [ ] **Step 2: Write tests for `resume-history-store`**

```typescript
import { describe, it, expect, beforeEach } from "vitest"
import { useResumeHistoryStore } from "./resume-history-store"
import type { Resume } from "@/types/resume"

const makeResume = (name: string): Resume => ({
  id: "test-id",
  name,
  sections: [],
  meta: { templateId: "classic", createdAt: "", updatedAt: "" },
})

describe("resume-history-store", () => {
  beforeEach(() => {
    useResumeHistoryStore.setState({ undoStack: [], redoStack: [] })
  })

  it("pushSnapshot adds to undo stack", () => {
    const r = makeResume("v1")
    useResumeHistoryStore.getState().pushSnapshot(r, "edit")
    expect(useResumeHistoryStore.getState().undoStack).toHaveLength(1)
  })

  it("undo returns the snapshot and moves it to redo", () => {
    const v1 = makeResume("v1")
    const v2 = makeResume("v2")
    useResumeHistoryStore.getState().pushSnapshot(v1, "edit")
    useResumeHistoryStore.getState().pushSnapshot(v2, "edit")
    const restored = useResumeHistoryStore.getState().undo()
    expect(restored?.name).toBe("v2")
    expect(useResumeHistoryStore.getState().redoStack).toHaveLength(1)
  })

  it("redo restores from redo stack", () => {
    const v1 = makeResume("v1")
    const v2 = makeResume("v2")
    useResumeHistoryStore.getState().pushSnapshot(v1, "edit")
    useResumeHistoryStore.getState().pushSnapshot(v2, "edit")
    useResumeHistoryStore.getState().undo()
    const restored = useResumeHistoryStore.getState().redo()
    expect(restored?.name).toBe("v2")
  })

  it("new pushSnapshot clears redo stack", () => {
    useResumeHistoryStore.getState().pushSnapshot(makeResume("v1"), "edit")
    useResumeHistoryStore.getState().pushSnapshot(makeResume("v2"), "edit")
    useResumeHistoryStore.getState().undo()
    useResumeHistoryStore.getState().pushSnapshot(makeResume("v3"), "edit")
    expect(useResumeHistoryStore.getState().redoStack).toHaveLength(0)
  })

  it("limits stack to MAX_STACK (50)", () => {
    for (let i = 0; i < 60; i++) {
      useResumeHistoryStore.getState().pushSnapshot(makeResume(`v${i}`), "edit")
    }
    expect(useResumeHistoryStore.getState().undoStack.length).toBe(50)
  })
})
```

- [ ] **Step 3: Wire history store into `resume-store.ts`**

In `resume-store.ts`, modify `updateResume`:

```typescript
import { useResumeHistoryStore } from "./resume-history-store"

// Inside updateResume:
updateResume: (resume: Resume) => {
  const state = get()
  const prev = state.resumes.find(r => r.id === resume.id)
  if (prev && prev !== resume) {
    // Avoid double-snapshotting on debounced auto-save
    useResumeHistoryStore.getState().pushSnapshot(prev, "编辑简历")
  }
  // ...existing update logic...
}
```

Note: the snapshot is of `prev` (before the change), not `resume` (after). This means `undo()` returns the state before the last edit.

- [ ] **Step 4: Update EditorPage — add undo/redo toolbar buttons and wire shortcuts**

Add undo/redo buttons to the `Toolbar` component:

```tsx
{/* Undo/Redo */}
<Button
  variant="ghost"
  size="icon-sm"
  className="h-8 w-8"
  onClick={() => {
    const prev = useResumeHistoryStore.getState().undo()
    if (prev && currentResume) {
      updateResume(prev)
    }
  }}
  disabled={!useResumeHistoryStore.getState().canUndo}
  title="撤销 (⌘Z)"
>
  <RotateCcw className="size-3.5" />
</Button>
<Button
  variant="ghost"
  size="icon-sm"
  className="h-8 w-8"
  onClick={() => {
    const next = useResumeHistoryStore.getState().redo()
    if (next && currentResume) {
      updateResume(next)
    }
  }}
  disabled={!useResumeHistoryStore.getState().canRedo}
  title="重做 (⇧⌘Z)"
>
  <RotateCcw className="size-3.5 rotate-y-180" />
</Button>
```

Update the keyboard shortcuts in `EditorPage`:

```typescript
// Replace existing ⌘Z / ⇧⌘Z handlers that used ai-activity-store
if (e.key === "z" && e.shiftKey) {
  e.preventDefault()
  const next = useResumeHistoryStore.getState().redo()
  if (next && currentResume) {
    updateResume(next)
    toast.success("已重做", { duration: 1500 })
  }
} else if (e.key === "z") {
  e.preventDefault()
  const prev = useResumeHistoryStore.getState().undo()
  if (prev && currentResume) {
    updateResume(prev)
    toast.success("已撤销", { duration: 1500 })
  }
}
```

Remove `useAIActivityStore` import from EditorPage.

- [ ] **Step 5: Delete `ai-activity-store.ts`**

```bash
git rm src/store/ai-activity-store.ts
```

- [ ] **Step 6: Run tests**

```bash
npx vitest run
```

Expected: All tests pass (including the new history store tests).

- [ ] **Step 7: Verify build**

```bash
npx tsc --noEmit
```

Expected: No type errors (ai-activity-store import removed from EditorPage).

- [ ] **Step 8: Commit**

```bash
git add src/store/resume-history-store.ts src/store/resume-history-store.test.ts src/store/resume-store.ts src/pages/EditorPage.tsx
git rm src/store/ai-activity-store.ts
git commit -m "feat(editor): add snapshot-based undo/redo with toolbar buttons"
```

---

### Task 9: Final integration verification

**Files:**
- Verify: all modified and new files
- Delete: `src/components/editor/section-completion.ts` (if forwarding layer is no longer imported)

- [ ] **Step 1: Check for remaining references to deleted files**

```bash
rg "ai-copilot-sidebar" src/
rg "ai-activity-store" src/
rg "ai-audit-rules" src/
rg "from.*section-completion" src/
```

If any references remain, update them.

- [ ] **Step 2: Delete `section-completion.ts` if no longer imported**

Check if any file still imports from `section-completion.ts`:

```bash
rg "section-completion" src/
```

If no imports exist:

```bash
git rm src/components/editor/section-completion.ts
```

- [ ] **Step 3: Full test suite**

```bash
npx vitest run
```

Expected: All tests pass.

- [ ] **Step 4: Full type check**

```bash
npx tsc --noEmit
```

Expected: No type errors.

- [ ] **Step 5: Commit cleanup**

```bash
git add -A
git commit -m "chore: cleanup deleted files and finalize migration"
```

---

### Task 10: Write `diff` integration test

**Files:**
- Create: `src/components/app/diff-view.test.tsx`

- [ ] **Step 1: Write DiffView tests**

```typescript
import { describe, it, expect } from "vitest"
import { render, screen } from "@testing-library/react"
import { DiffView } from "./diff-view"

describe("DiffView", () => {
  it("renders unchanged text in inline mode", () => {
    const { container } = render(<DiffView oldText="hello world" newText="hello world" />)
    expect(container.textContent).toContain("hello world")
  })

  it("highlights added words in green", () => {
    const { container } = render(<DiffView oldText="hello" newText="hello world" />)
    const added = container.querySelector(".bg-success\\/20")
    expect(added?.textContent).toBe(" world")
  })

  it("highlights removed words in red", () => {
    const { container } = render(<DiffView oldText="hello world" newText="hello" />)
    const removed = container.querySelector(".bg-destructive\\/15")
    expect(removed?.textContent).toBe(" world")
  })

  it("renders side-by-side mode with two columns", () => {
    const { container } = render(
      <DiffView oldText="old text" newText="new text" mode="side-by-side" />
    )
    const columns = container.querySelectorAll(".grid-cols-2 > div")
    expect(columns).toHaveLength(2)
  })
})
```

- [ ] **Step 2: Run tests**

```bash
npx vitest run src/components/app/diff-view.test.tsx
```

Expected: All tests pass.

- [ ] **Step 3: Commit**

```bash
git add src/components/app/diff-view.test.tsx
git commit -m "test: add DiffView component tests"
```
