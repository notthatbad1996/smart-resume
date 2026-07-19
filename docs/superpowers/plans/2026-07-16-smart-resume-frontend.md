# Smart Resume Frontend — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a smart resume management and optimization SPA with AI-assisted content generation.

**Architecture:** Structured-form resume editor with IndexedDB persistence, pluggable AI provider layer, multi-template print preview. Data flows through Zod → Dexie → Zustand → React components — one direction, clear boundaries.

**Tech Stack:** React 19, Vite 8, TypeScript strict, Tailwind CSS 4, shadcn/ui, Zustand, Dexie.js, react-hook-form + zod, react-router-dom v7, react-dnd, lucide-react, react-to-print, Vitest + @testing-library/react

## Global Constraints

- All dependencies at latest stable versions
- TypeScript with `strict: true`
- Source files under `src/`, component files under `src/components/`
- Zod schemas are source of truth for resume shapes; TypeScript interfaces derived via `z.infer`
- AI providers implement a single `AIProvider` interface; adding a new provider = implement + register
- All AI-generated content requires explicit user acceptance before modifying resume
- Templates are pure rendering components receiving `Resume` props — never modify data
- Tests for data layer and stores; smoke tests for UI components

---

### Task 1: Project Scaffold and Base Configuration

**Files:**
- Create: `package.json`
- Create: `vite.config.ts`
- Create: `tsconfig.json`
- Create: `tsconfig.app.json`
- Create: `tsconfig.node.json`
- Create: `index.html`
- Create: `postcss.config.js`
- Create: `src/index.css`
- Create: `src/vite-env.d.ts`
- Create: `src/main.tsx`
- Create: `src/App.tsx`
- Create: `components.json`
- Create: `src/lib/utils.ts`
- Create: `vitest.config.ts` (or merge into vite.config.ts)

**Interfaces:**
- Consumes: nothing (first task)
- Produces: working dev server on `localhost:5173`, Vitest runnable, shadcn/ui ready

- [ ] **Step 1: Create Vite project**

```bash
npm create vite@latest smart-resume -- --template react-ts
cd smart-resume
```

Run: `npm create vite@latest . -- --template react-ts` inside the existing directory. If prompted, confirm overwrite of existing files.

- [ ] **Step 2: Install all dependencies**

```bash
npm install zustand dexie react-hook-form @hookform/resolvers zod react-router-dom react-dnd react-dnd-html5-backend react-to-print lucide-react
npm install -D @types/react @types/react-dom typescript vitest @testing-library/react @testing-library/jest-dom jsdom @tailwindcss/vite tailwindcss
```

Expected: all packages install without errors.

- [ ] **Step 3: Initialize shadcn/ui**

```bash
npx shadcn@latest init
```

Choose defaults: TypeScript, `./src/components/ui` for components, `./src/lib/utils` for utils. Select all default components when asked.

Then add the components you'll need:

```bash
npx shadcn@latest add button input label card dialog toast tabs select textarea separator scroll-area
```

- [ ] **Step 4: Configure Vite**

`vite.config.ts`:
```typescript
import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"
import path from "path"

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: "./src/test-setup.ts",
  },
})
```

- [ ] **Step 5: Configure TypeScript**

`tsconfig.app.json` (update existing):
```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "isolatedModules": true,
    "moduleDetection": "force",
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "baseUrl": ".",
    "paths": { "@/*": ["./src/*"] }
  },
  "include": ["src"]
}
```

- [ ] **Step 6: Set up test setup and base CSS**

Create `src/test-setup.ts`:
```typescript
import "@testing-library/jest-dom"
```

`src/index.css`:
```css
@import "tailwindcss";

@theme {
  --font-sans: 'Inter', sans-serif;
}

@custom-variant dark (&:is(.dark *));

@layer base {
  :root {
    --background: 0 0% 100%;
    --foreground: 222.2 84% 4.9%;
    /* ... rest of shadcn CSS variables */
  }
}
```

Copy the full CSS variables from shadcn/ui's default output. The init command in Step 3 generates these in `src/index.css`.

- [ ] **Step 7: Create App.tsx shell**

`src/App.tsx`:
```typescript
function App() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <p className="p-8 text-lg">Smart Resume</p>
    </div>
  )
}

export default App
```

- [ ] **Step 8: Verify setup**

```bash
npm run dev &
sleep 3
curl -s http://localhost:5173 | head -20
```

Expected: HTML with "Smart Resume" text rendered. Kill the dev server afterwards (`kill %1`).

```bash
npx vitest run
```

Expected: 0 tests found, but exit code 0 (no crashes).

- [ ] **Step 9: Commit**

```bash
git init
git add -A
git commit -m "feat: scaffold project with Vite 8, React 19, shadcn/ui, Tailwind 4"
```

---

### Task 2: Data Layer — Types, Database, and Stores

**Files:**
- Create: `src/types/resume.ts`
- Create: `src/types/resume.test.ts`
- Create: `src/db/index.ts`
- Create: `src/db/index.test.ts`
- Create: `src/store/settings-store.ts`
- Create: `src/store/resume-store.ts`
- Create: `src/store/resume-store.test.ts`
- Create: `src/store/settings-store.test.ts`
- Modify: `src/index.css` (add shadcn CSS variables if not done)

**Interfaces:**
- Consumes: nothing beyond Task 1
- Produces:
  - `types/resume.ts` — all resume schemas and types
  - `db.getResumes(): Promise<Resume[]>`
  - `db.getResume(id: string): Promise<Resume | undefined>`
  - `db.putResume(resume: Resume): Promise<void>`
  - `db.deleteResume(id: string): Promise<void>`
  - `db.putSetting<T>(key: string, value: T): Promise<void>`
  - `db.getSetting<T>(key: string): Promise<T | undefined>`
  - `useResumeStore` (Zustand) — `resumes`, `currentId`, `setCurrent`, `addResume`, `updateResume`, `deleteResume`, `duplicateResume`
  - `useSettingsStore` (Zustand) — `apiKeys`, `provider`, `model`, `templateId`, `setApiKey`, `setProvider`, `setModel`, `hydrate`

- [ ] **Step 1: Write type definitions with Zod + z.infer**

`src/types/resume.ts`:
```typescript
import { z } from "zod"

export const BasicInfoSchema = z.object({
  name: z.string().min(1, "姓名必填"),
  title: z.string().min(1, "求职意向必填"),
  email: z.string().email("邮箱格式有误"),
  phone: z.string().min(1, "手机号必填"),
  location: z.string().optional(),
  links: z.array(z.object({ label: z.string(), url: z.string() })),
  summary: z.string().optional(),
})

export const EducationSchema = z.object({
  id: z.string(),
  school: z.string().min(1),
  major: z.string().min(1),
  degree: z.string().min(1),
  startDate: z.string(),
  endDate: z.string(),
  highlights: z.array(z.string()),
})

export const ExperienceSchema = z.object({
  id: z.string(),
  company: z.string().min(1),
  role: z.string().min(1),
  startDate: z.string(),
  endDate: z.string(),
  bullets: z.array(z.string()),
})

export const ProjectSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  role: z.string().optional(),
  description: z.string().optional(),
  bullets: z.array(z.string()),
  link: z.string().optional(),
})

export const SkillSchema = z.object({
  id: z.string(),
  category: z.string().min(1),
  items: z.array(z.string()),
})

export const SectionSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("basic"), title: z.string(), fields: BasicInfoSchema }),
  z.object({ kind: z.literal("education"), title: z.string(), items: z.array(EducationSchema) }),
  z.object({ kind: z.literal("experience"), title: z.string(), items: z.array(ExperienceSchema) }),
  z.object({ kind: z.literal("project"), title: z.string(), items: z.array(ProjectSchema) }),
  z.object({ kind: z.literal("skill"), title: z.string(), items: z.array(SkillSchema) }),
  z.object({ kind: z.literal("custom"), title: z.string(), content: z.string() }),
])

export const ResumeSchema = z.object({
  id: z.string(),
  name: z.string().min(1, "简历名称必填"),
  sections: z.array(SectionSchema).min(1, "至少一个模块"),
  meta: z.object({
    templateId: z.string().default("classic"),
    createdAt: z.string(),
    updatedAt: z.string(),
  }),
})

export type BasicInfo = z.infer<typeof BasicInfoSchema>
export type Education = z.infer<typeof EducationSchema>
export type Experience = z.infer<typeof ExperienceSchema>
export type Project = z.infer<typeof ProjectSchema>
export type Skill = z.infer<typeof SkillSchema>
export type ResumeSection = z.infer<typeof SectionSchema>
export type Resume = z.infer<typeof ResumeSchema>
```

- [ ] **Step 2: Write type validation test**

`src/types/resume.test.ts`:
```typescript
import { describe, it, expect } from "vitest"
import { ResumeSchema, BasicInfoSchema } from "./resume"

describe("ResumeSchema", () => {
  it("rejects empty name", () => {
    const result = ResumeSchema.safeParse({ id: "1", name: "", sections: [], meta: { templateId: "classic", createdAt: "", updatedAt: "" } })
    expect(result.success).toBe(false)
  })

  it("rejects missing sections", () => {
    const result = ResumeSchema.safeParse({ id: "1", name: "Test", sections: [], meta: { templateId: "classic", createdAt: "", updatedAt: "" } })
    expect(result.success).toBe(false)
  })

  it("parses valid resume", () => {
    const data = {
      id: "1",
      name: "My Resume",
      sections: [
        {
          kind: "basic" as const,
          title: "基本信息",
          fields: { name: "张三", title: "前端开发", email: "a@b.com", phone: "13800000000", links: [] },
        },
      ],
      meta: { templateId: "classic", createdAt: "2026-01-01", updatedAt: "2026-01-01" },
    }
    expect(ResumeSchema.safeParse(data).success).toBe(true)
  })

  it("rejects invalid email", () => {
    const result = BasicInfoSchema.safeParse({ name: "1", title: "1", email: "bad", phone: "1", links: [] })
    expect(result.success).toBe(false)
  })
})
```

- [ ] **Step 3: Run tests — they should pass**

```bash
npx vitest run src/types/resume.test.ts
```

Expected: 4 tests, all passing.

- [ ] **Step 4: Create Dexie database layer**

`src/db/index.ts`:
```typescript
import Dexie, { type Table } from "dexie"
import type { Resume } from "@/types/resume"

export class ResumeDB extends Dexie {
  resumes!: Table<Resume, string>
  settings!: Table<{ key: string; value: unknown }, string>

  constructor() {
    super("SmartResumeDB")
    this.version(2).stores({
      resumes: "id, name, meta.updatedAt",
      settings: "key",
    })
  }
}

const db = new ResumeDB()

export async function getResumes(): Promise<Resume[]> {
  return db.resumes.orderBy("meta.updatedAt").reverse().toArray()
}

export async function getResume(id: string): Promise<Resume | undefined> {
  return db.resumes.get(id)
}

export async function putResume(resume: Resume): Promise<void> {
  await db.resumes.put(resume)
}

export async function deleteResume(id: string): Promise<void> {
  await db.resumes.delete(id)
}

export async function putSetting<T>(key: string, value: T): Promise<void> {
  await db.settings.put({ key, value })
}

export async function getSetting<T>(key: string): Promise<T | undefined> {
  const row = await db.settings.get(key)
  return row?.value as T | undefined
}

export type ResumeDB = typeof db
```

- [ ] **Step 5: Write DB test**

`src/db/index.test.ts`:
```typescript
import { describe, it, expect, beforeAll } from "vitest"
import { getResumes, putResume, deleteResume, putSetting, getSetting } from "./index"
import type { Resume } from "@/types/resume"

const makeResume = (id: string): Resume => ({
  id,
  name: `Resume ${id}`,
  sections: [{
    kind: "basic",
    title: "基本信息",
    fields: { name: "T", title: "Dev", email: "a@b.com", phone: "1", links: [] },
  }],
  meta: { templateId: "classic", createdAt: "2026-01-01", updatedAt: "2026-01-01" },
})

beforeAll(async () => {
  await putSetting("test_key", "test_value")
})

describe("DB", () => {
  it("creates and reads a resume", async () => {
    const r = makeResume("test-1")
    await putResume(r)
    const resumes = await getResumes()
    expect(resumes.some(x => x.id === "test-1")).toBe(true)
  })

  it("deletes a resume", async () => {
    const r = makeResume("test-del")
    await putResume(r)
    await deleteResume("test-del")
    const resumes = await getResumes()
    expect(resumes.some(x => x.id === "test-del")).toBe(false)
  })

  it("reads/writes settings", async () => {
    const val = await getSetting<string>("test_key")
    expect(val).toBe("test_value")
  })
})
```

Requires adding `| undefined` to deleteResume return — check coverage after test run.

- [ ] **Step 6: Create Zustand stores**

`src/store/resume-store.ts`:
```typescript
import { create } from "zustand"
import type { Resume } from "@/types/resume"
import * as db from "@/db"

interface ResumeState {
  resumes: Resume[]
  currentId: string | null
  loading: boolean
  hydrate: () => Promise<void>
  setCurrent: (id: string) => void
  addResume: (r: Resume) => Promise<void>
  updateResume: (r: Resume) => Promise<void>
  deleteResume: (id: string) => Promise<void>
  duplicateResume: (id: string, name: string) => Promise<void>
}

export const useResumeStore = create<ResumeState>((set, get) => ({
  resumes: [],
  currentId: null,
  loading: true,
  hydrate: async () => {
    const resumes = await db.getResumes()
    set({ resumes, loading: false })
  },
  setCurrent: (id) => set({ currentId: id }),
  addResume: async (r) => {
    await db.putResume(r)
    set((s) => ({ resumes: [...s.resumes, r], currentId: r.id }))
  },
  updateResume: async (r) => {
    await db.putResume(r)
    set((s) => ({ resumes: s.resumes.map(x => x.id === r.id ? r : x) }))
  },
  deleteResume: async (id) => {
    await db.deleteResume(id)
    set((s) => ({ resumes: s.resumes.filter(x => x.id !== id), currentId: s.currentId === id ? null : s.currentId }))
  },
  duplicateResume: async (id, name) => {
    const s = get()
    const original = s.resumes.find(r => r.id === id)
    if (!original) return
    const copy: Resume = { ...original, id: crypto.randomUUID(), name, meta: { ...original.meta, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() } }
    await db.putResume(copy)
    set((st) => ({ resumes: [...st.resumes, copy], currentId: copy.id }))
  },
}))
```

`src/store/settings-store.ts`:
```typescript
import { create } from "zustand"
import * as db from "@/db"

interface SettingsState {
  apiKeys: Record<string, string>
  provider: string
  model: string
  temperature: number
  maxTokens: number
  templateId: string
  hydrated: boolean
  setApiKey: (provider: string, key: string) => Promise<void>
  setProvider: (p: string) => Promise<void>
  setModel: (m: string) => Promise<void>
  setTemperature: (t: number) => Promise<void>
  setTemplateId: (id: string) => Promise<void>
  hydrate: () => Promise<void>
}

const DEFAULTS = {
  provider: "openai",
  model: "gpt-4o",
  temperature: 0.7,
  maxTokens: 2048,
  templateId: "classic",
}

export const useSettingsStore = create<SettingsState>((set) => ({
  apiKeys: {},
  ...DEFAULTS,
  hydrated: false,
  setApiKey: async (provider, key) => {
    set((s) => ({ apiKeys: { ...s.apiKeys, [provider]: key } }))
    const keys = { ...useSettingsStore.getState().apiKeys, [provider]: key }
    await db.putSetting("apiKeys", keys)
  },
  setProvider: async (p) => {
    set({ provider: p })
    await db.putSetting("provider", p)
  },
  setModel: async (m) => {
    set({ model: m })
    await db.putSetting("model", m)
  },
  setTemperature: async (t) => {
    set({ temperature: t })
    await db.putSetting("temperature", t)
  },
  setTemplateId: async (id) => {
    set({ templateId: id })
    await db.putSetting("templateId", id)
  },
  hydrate: async () => {
    const [apiKeys, provider, model, temperature, templateId] = await Promise.all([
      db.getSetting<Record<string, string>>("apiKeys"),
      db.getSetting<string>("provider"),
      db.getSetting<string>("model"),
      db.getSetting<number>("temperature"),
      db.getSetting<string>("templateId"),
    ])
    set({
      apiKeys: apiKeys ?? {},
      provider: provider ?? DEFAULTS.provider,
      model: model ?? DEFAULTS.model,
      temperature: temperature ?? DEFAULTS.temperature,
      templateId: templateId ?? DEFAULTS.templateId,
      hydrated: true,
    })
  },
}))
```

- [ ] **Step 7: Write store tests**

`src/store/resume-store.test.ts`:
```typescript
import { describe, it, expect, beforeAll } from "vitest"
import { useResumeStore } from "./resume-store"

describe("resumeStore", () => {
  beforeAll(async () => {
    useResumeStore.setState({ resumes: [], currentId: null })
  })

  it("has empty initial state", () => {
    const s = useResumeStore.getState()
    expect(s.resumes).toHaveLength(0)
    expect(s.currentId).toBeNull()
  })

  it("setCurrent updates currentId", () => {
    useResumeStore.getState().setCurrent("abc")
    expect(useResumeStore.getState().currentId).toBe("abc")
  })
})
```

`src/store/settings-store.test.ts`:
```typescript
import { describe, it, expect } from "vitest"
import { useSettingsStore } from "./settings-store"

describe("settingsStore", () => {
  it("has defaults", () => {
    const s = useSettingsStore.getState()
    expect(s.provider).toBe("openai")
    expect(s.templateId).toBe("classic")
  })

  it("setProvider updates provider", async () => {
    await useSettingsStore.getState().setProvider("claude")
    expect(useSettingsStore.getState().provider).toBe("claude")
    // reset
    await useSettingsStore.getState().setProvider("openai")
  })
})
```

- [ ] **Step 8: Run all data layer tests**

```bash
npx vitest run src/types/resume.test.ts src/db/index.test.ts src/store/resume-store.test.ts src/store/settings-store.test.ts
```

Expected: all tests passing.

- [ ] **Step 9: Commit**

```bash
git add -A && git commit -m "feat: add data layer — types, Dexie DB, Zustand stores"
```

---

### Task 3: AI Layer

**Files:**
- Create: `src/ai/provider.ts`
- Create: `src/ai/prompts.ts`
- Create: `src/ai/providers/openai.ts`
- Create: `src/ai/index.ts`
- Create: `src/store/ai-store.ts`
- Create: `src/ai/provider.test.ts`
- Create: `src/store/ai-store.test.ts`

**Interfaces:**
- Consumes: none (standalone module)
- Produces:
  - `AIProvider` interface
  - `Registry.registerProvider(p: AIProvider): void`
  - `Registry.getProvider(id: string): AIProvider`
  - `prompts.rewriteBullet(input: string): string`
  - `prompts.jdAnalysis(resume: Resume, jd: string): string`
  - `prompts.customVersion(resume: Resume, jd: string): string`
  - `prompts.score(resume: Resume): string`
  - `useAIStore` — `streaming`, `error`, `abortController`, `streamChat()`
- Depends on: `types/resume.ts` for prompt signatures, `useSettingsStore` for provider config

- [ ] **Step 1: Write AI provider interface and registry**

`src/ai/provider.ts`:
```typescript
export interface ChatMessage {
  role: "system" | "user" | "assistant"
  content: string
}

export interface ChatRequest {
  model: string
  messages: ChatMessage[]
  temperature?: number
  maxTokens?: number
  signal?: AbortSignal
}

export interface AIProvider {
  id: string
  name: string
  chatStream(req: ChatRequest): Promise<ReadableStream<string>>
  validateKey(key: string): Promise<boolean>
}

class ProviderRegistry {
  private providers = new Map<string, AIProvider>()

  register(p: AIProvider) {
    this.providers.set(p.id, p)
  }

  get(id: string): AIProvider {
    const p = this.providers.get(id)
    if (!p) throw new Error(`Unknown provider: ${id}`)
    return p
  }

  list(): AIProvider[] {
    return Array.from(this.providers.values())
  }
}

export const registry = new ProviderRegistry()
```

`src/ai/providers/openai.ts`:
```typescript
import type { AIProvider, ChatRequest } from "../provider"

export const openai: AIProvider = {
  id: "openai",
  name: "OpenAI",
  async chatStream(req: ChatRequest): Promise<ReadableStream<string>> {
    const { model, messages, temperature, maxTokens, signal } = req
    const apiKey = req.messages[0]?.content // key passed via first message content placeholder — see registry usage
    const resp = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({ model, messages, temperature, max_tokens: maxTokens, stream: true }),
      signal,
    })
    if (!resp.ok) throw new Error(`OpenAI API error: ${resp.status}`)
    const reader = resp.body!.getReader()
    const decoder = new TextDecoder()
    return new ReadableStream<string>({
      async start(controller) {
        let buffer = ""
        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          buffer += decoder.decode(value, { stream: true })
          const lines = buffer.split("\n")
          buffer = lines.pop() ?? ""
          for (const line of lines) {
            const trimmed = line.trim()
            if (!trimmed || trimmed === "data: [DONE]") continue
            if (!trimmed.startsWith("data: ")) continue
            try {
              const json = JSON.parse(trimmed.slice(6))
              const text = json.choices?.[0]?.delta?.content
              if (text) controller.enqueue(text)
            } catch { /* skip malformed chunk */ }
          }
        }
        controller.close()
      },
    })
  },
  async validateKey(key: string): Promise<boolean> {
    try {
      const resp = await fetch("https://api.openai.com/v1/models", {
        headers: { Authorization: `Bearer ${key}` },
      })
      return resp.ok
    } catch { return false }
  },
}
```

`src/ai/index.ts` — register providers:
```typescript
import { registry } from "./provider"
import { openai } from "./providers/openai"

registry.register(openai)

export { registry } from "./provider"
export type { AIProvider, ChatRequest, ChatMessage } from "./provider"
```

- [ ] **Step 2: Write prompt templates**

`src/ai/prompts.ts`:
```typescript
import type { Resume } from "@/types/resume"

export function rewriteBullet(input: string, starContext?: string): string {
  return `你是一个简历优化助手。请用 STAR 法则(Situation, Task, Action, Result)改写以下简历要点，使其更专业、更有说服力。保持简洁(1-3句话)。

原始内容: "${input}"
${starContext ? `背景信息: ${starContext}` : ""}

请直接输出改写结果，不要加前缀。`
}

export function jdAnalysis(resume: Resume, jd: string): string {
  const resumeText = JSON.stringify(resume, null, 2)
  return `你是一个招聘顾问。请分析以下简历与职位描述的匹配度。

职位描述:
${jd}

简历:
${resumeText}

请给出:
1. 总体匹配度评分(百分比,整数)
2. 匹配的优势(列出3-5项)
3. 缺失或需要补充的内容(列出3-5项)
4. 针对该职位修改简历的具体建议(3-5条)

请用 Markdown 格式输出。`
}

export function customVersion(resume: Resume, jd: string): string {
  const resumeText = JSON.stringify(resume, null, 2)
  return `你是一个简历定制专家。请根据以下目标职位描述，优化简历内容。

目标职位描述:
${jd}

原始简历:
${resumeText}

请针对该职位优化简历各模块:
1. 调整模块顺序，优先展示与职位相关的内容
2. 改写工作经历和项目中的要点，突出与 JD 的匹配点
3. 调整技能分类，保留相关技能
4. 整个简历突出核心能力

请以 JSON 格式输出完整的定制版简历(与原简历结构一致，只修改 sections 内容)。不要加注释或额外说明。`
}

export function score(resume: Resume): string {
  const resumeText = JSON.stringify(resume, null, 2)
  return `你是一个简历评审专家。请评审以下简历，给出评分和改进建议。

简历:
${resumeText}

请按以下维度评分(每项0-100):
1. 内容完整性 - 基本信息、经历、技能等是否齐全
2. 表达质量 - 描述是否专业、有说服力
3. 量化成果 - 是否有量化数据和具体成果
4. 关键词密度 - 是否包含目标行业关键词
5. 格式规范 - 结构是否清晰、一致

请用 Markdown 输出，每个维度一行，格式: **维度名**: 评分/100 (评价)`
}
```

- [ ] **Step 3: Create AI store**

`src/store/ai-store.ts`:
```typescript
import { create } from "zustand"
import { registry } from "@/ai"
import { useSettingsStore } from "./settings-store"

interface AIState {
  streaming: boolean
  error: string | null
  abortController: AbortController | null
  streamChat: (prompt: string) => AsyncGenerator<string, void, unknown>
  cancel: () => void
}

export const useAIStore = create<AIState>((set, get) => ({
  streaming: false,
  error: null,
  abortController: null,

  async *streamChat(prompt: string): AsyncGenerator<string, void, unknown> {
    const settings = useSettingsStore.getState()
    const provider = registry.get(settings.provider)
    const apiKey = settings.apiKeys[settings.provider]

    if (!apiKey) {
      set({ error: "请先在设置中配置 API Key" })
      return
    }

    const abortController = new AbortController()
    set({ streaming: true, error: null, abortController })

    try {
      const messages = [
        { role: "system" as const, content: prompt },
        { role: "user" as const, content: apiKey },
      ]
      const req = {
        model: settings.model,
        messages,
        temperature: settings.temperature,
        maxTokens: settings.maxTokens,
        signal: abortController.signal,
      }
      const stream = await provider.chatStream(req)
      const reader = stream.getReader()
      const decoder = new TextDecoder()

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        yield value
      }
    } catch (e: unknown) {
      if (e instanceof DOMException && e.name === "AbortError") return
      set({ error: e instanceof Error ? e.message : "AI 请求失败" })
    } finally {
      set({ streaming: false, abortController: null })
    }
  },

  cancel: () => {
    const { abortController } = get()
    abortController?.abort()
    set({ streaming: false, abortController: null })
  },
}))
```

- [ ] **Step 4: Write AI provider test**

`src/ai/provider.test.ts`:
```typescript
import { describe, it, expect, vi } from "vitest"
import { registry } from "./index"

describe("AI Provider Registry", () => {
  it("registers and retrieves providers", () => {
    const p = registry.get("openai")
    expect(p).toBeDefined()
    expect(p.id).toBe("openai")
  })

  it("lists all providers", () => {
    expect(registry.list().length).toBeGreaterThan(0)
  })

  it("throws for unknown provider", () => {
    expect(() => registry.get("nonexistent")).toThrow()
  })
})

describe("OpenAI Provider", () => {
  it("validateKey returns false for bad keys", async () => {
    const provider = registry.get("openai")
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("Unauthorized"))
    const result = await provider.validateKey("bad-key")
    expect(result).toBe(false)
    vi.restoreAllMocks()
  })
})
```

- [ ] **Step 5: Write AI store test**

`src/store/ai-store.test.ts`:
```typescript
import { describe, it, expect } from "vitest"
import { useAIStore } from "./ai-store"
import { useSettingsStore } from "./settings-store"

describe("aiStore", () => {
  it("starts with default state", () => {
    const s = useAIStore.getState()
    expect(s.streaming).toBe(false)
    expect(s.error).toBeNull()
    expect(s.abortController).toBeNull()
  })

  it("cancel aborts and resets", () => {
    const s = useAIStore.getState()
    s.cancel()
    expect(useAIStore.getState().streaming).toBe(false)
  })
})
```

- [ ] **Step 6: Run AI layer tests**

```bash
npx vitest run src/ai/provider.test.ts src/store/ai-store.test.ts
```

Expected: all passing.

- [ ] **Step 7: Commit**

```bash
git add -A && git commit -m "feat: add AI layer — provider registry, prompts, streaming store"
```

---

### Task 4: Editor Components

**Files:**
- Create: `src/components/editor/SectionWrapper.tsx`
- Create: `src/components/editor/BasicSection.tsx`
- Create: `src/components/editor/EducationSection.tsx`
- Create: `src/components/editor/ExperienceSection.tsx`
- Create: `src/components/editor/ProjectSection.tsx`
- Create: `src/components/editor/SkillSection.tsx`
- Create: `src/components/editor/CustomSection.tsx`
- Create: `src/components/editor/BulletEditor.tsx`
- Create: `src/components/editor/EditorForm.tsx`

**Interfaces:**
- Consumes: types/resume.ts types, `useResumeStore`, `useAIStore`
- Produces:
  - `SectionWrapper` — drag-drop container for sections
  - `BasicSection` — form for basic info
  - `EducationSection` — form for education entries
  - `ExperienceSection` — form for work experience
  - `ProjectSection` — form for projects
  - `SkillSection` — form for skills
  - `CustomSection` — free-text section
  - `BulletEditor` — editable bullet list with AI button
  - `EditorForm` — full form with all sections

- [ ] **Step 1: Create BulletEditor (shared by experience/project/education)**

`src/components/editor/BulletEditor.tsx`:
```tsx
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Plus, X, Sparkles } from "lucide-react"

interface BulletEditorProps {
  bullets: string[]
  onChange: (bullets: string[]) => void
  onAIRewrite?: (index: number) => void
}

export function BulletEditor({ bullets, onChange, onAIRewrite }: BulletEditorProps) {
  return (
    <div className="space-y-2">
      {bullets.map((b, i) => (
        <div key={i} className="flex gap-2 items-start">
          <Textarea
            value={b}
            onChange={(e) => {
              const next = [...bullets]
              next[i] = e.target.value
              onChange(next)
            }}
            className="min-h-[60px] resize-y"
            placeholder="输入经历要点..."
          />
          {onAIRewrite && (
            <Button variant="ghost" size="icon" onClick={() => onAIRewrite(i)} title="AI 优化">
              <Sparkles className="size-4" />
            </Button>
          )}
          <Button variant="ghost" size="icon" onClick={() => onChange(bullets.filter((_, j) => j !== i))}>
            <X className="size-4" />
          </Button>
        </div>
      ))}
      <Button variant="outline" size="sm" onClick={() => onChange([...bullets, ""])}>
        <Plus className="size-4 mr-1" /> 添加要点
      </Button>
    </div>
  )
}
```

- [ ] **Step 2: Create BasicSection**

`src/components/editor/BasicSection.tsx`:
```tsx
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { X, Plus } from "lucide-react"
import type { BasicInfo } from "@/types/resume"

interface BasicSectionProps {
  fields: BasicInfo
  onChange: (fields: BasicInfo) => void
}

export function BasicSection({ fields, onChange }: BasicSectionProps) {
  const set = (key: keyof BasicInfo, value: unknown) => onChange({ ...fields, [key]: value as never })

  return (
    <div className="grid grid-cols-2 gap-4">
      <div>
        <Label>姓名</Label>
        <Input value={fields.name} onChange={(e) => set("name", e.target.value)} />
      </div>
      <div>
        <Label>求职意向</Label>
        <Input value={fields.title} onChange={(e) => set("title", e.target.value)} />
      </div>
      <div>
        <Label>邮箱</Label>
        <Input value={fields.email} onChange={(e) => set("email", e.target.value)} />
      </div>
      <div>
        <Label>手机</Label>
        <Input value={fields.phone} onChange={(e) => set("phone", e.target.value)} />
      </div>
      <div className="col-span-2">
        <Label>所在地</Label>
        <Input value={fields.location ?? ""} onChange={(e) => set("location", e.target.value)} />
      </div>
      <div className="col-span-2">
        <Label>个人简介</Label>
        <Textarea value={fields.summary ?? ""} onChange={(e) => set("summary", e.target.value)} rows={3} />
      </div>
      <div className="col-span-2 space-y-2">
        <Label>社交链接</Label>
        {fields.links.map((link, i) => (
          <div key={i} className="flex gap-2">
            <Input placeholder="标签" value={link.label} onChange={(e) => {
              const next = [...fields.links]; next[i] = { ...link, label: e.target.value }; set("links", next)
            }} />
            <Input placeholder="URL" value={link.url} onChange={(e) => {
              const next = [...fields.links]; next[i] = { ...link, url: e.target.value }; set("links", next)
            }} />
            <Button variant="ghost" size="icon" onClick={() => set("links", fields.links.filter((_, j) => j !== i))}>
              <X className="size-4" />
            </Button>
          </div>
        ))}
        <Button variant="outline" size="sm" onClick={() => set("links", [...fields.links, { label: "", url: "" }])}>
          <Plus className="size-4 mr-1" /> 添加链接
        </Button>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Create remaining section components**

Each section follows the same pattern. Key implementations:

`src/components/editor/ExperienceSection.tsx` — renders list of experience items, each editable with BulletEditor:

```tsx
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Plus, Trash2 } from "lucide-react"
import { BulletEditor } from "./BulletEditor"
import type { Experience } from "@/types/resume"

interface ExperienceSectionProps {
  items: Experience[]
  onChange: (items: Experience[]) => void
  onAIRewrite?: (itemIndex: number, bulletIndex: number) => void
}

export function ExperienceSection({ items, onChange, onAIRewrite }: ExperienceSectionProps) {
  const updateItem = (i: number, item: Experience) => {
    const next = [...items]; next[i] = item; onChange(next)
  }

  return (
    <div className="space-y-4">
      {items.map((item, i) => (
        <Card key={item.id}>
          <CardHeader className="pb-2 flex-row justify-between items-center">
            <CardTitle className="text-base">{item.company || "新经历"}</CardTitle>
            <Button variant="ghost" size="icon" onClick={() => onChange(items.filter((_, j) => j !== i))}>
              <Trash2 className="size-4" />
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div><Label>公司</Label><Input value={item.company} onChange={e => updateItem(i, { ...item, company: e.target.value })} /></div>
              <div><Label>职位</Label><Input value={item.role} onChange={e => updateItem(i, { ...item, role: e.target.value })} /></div>
              <div><Label>开始日期</Label><Input type="month" value={item.startDate} onChange={e => updateItem(i, { ...item, startDate: e.target.value })} /></div>
              <div><Label>结束日期</Label><Input type="month" value={item.endDate} onChange={e => updateItem(i, { ...item, endDate: e.target.value })} /></div>
            </div>
            <div><Label>工作要点</Label>
              <BulletEditor
                bullets={item.bullets}
                onChange={(bullets) => updateItem(i, { ...item, bullets })}
                onAIRewrite={onAIRewrite ? (bi) => onAIRewrite(i, bi) : undefined}
              />
            </div>
          </CardContent>
        </Card>
      ))}
      <Button variant="outline" onClick={() => onChange([...items, {
        id: crypto.randomUUID(), company: "", role: "", startDate: "", endDate: "", bullets: [""],
      }])}>
        <Plus className="size-4 mr-1" /> 添加工作经历
      </Button>
    </div>
  )
}
```

`EducationSection`, `ProjectSection`, `SkillSection`, `CustomSection` follow the same pattern — each renders cards/forms for their item type with add/delete/list controls.

- [ ] **Step 4: Create SectionWrapper (drag-drop)**

`src/components/editor/SectionWrapper.tsx` — minimal wrapper that just provides layout for now (full react-dnd integration can be layered):

```tsx
import { GripVertical } from "lucide-react"
import type { ReactNode } from "react"

import { Button } from "@/components/ui/button"
import { GripVertical, ChevronUp, ChevronDown, X } from "lucide-react"
import type { ReactNode } from "react"

interface SectionWrapperProps {
  title: string
  children: ReactNode
  onDelete?: () => void
  onMoveUp?: () => void
  onMoveDown?: () => void
}

export function SectionWrapper({ title, children, onDelete, onMoveUp, onMoveDown }: SectionWrapperProps) {
  return (
    <div className="border rounded-lg p-4 bg-card">
      <div className="flex items-center gap-1 mb-4">
        <GripVertical className="size-4 text-muted-foreground cursor-grab" />
        <h3 className="font-semibold text-sm uppercase tracking-wide text-muted-foreground flex-1">{title}</h3>
        {onMoveUp && <Button variant="ghost" size="icon" onClick={onMoveUp}><ChevronUp className="size-3" /></Button>}
        {onMoveDown && <Button variant="ghost" size="icon" onClick={onMoveDown}><ChevronDown className="size-3" /></Button>}
        {onDelete && <Button variant="ghost" size="icon" onClick={onDelete}><X className="size-3" /></Button>}
      </div>
      {children}
    </div>
  )
}
```

- [ ] **Step 5: Create EditorForm (main form container)**

`src/components/editor/EditorForm.tsx`:
```tsx
import { useResumeStore } from "@/store/resume-store"
import { SectionWrapper } from "./SectionWrapper"
import { BasicSection } from "./BasicSection"
import { EducationSection } from "./EducationSection"
import { ExperienceSection } from "./ExperienceSection"
import { ProjectSection } from "./ProjectSection"
import { SkillSection } from "./SkillSection"
import { CustomSection } from "./CustomSection"
import type { ResumeSection, Resume } from "@/types/resume"

export function EditorForm() {
  const resume = useResumeStore((s) => {
    if (!s.currentId) return null
    return s.resumes.find(r => r.id === s.currentId) ?? null
  })
  const updateResume = useResumeStore((s) => s.updateResume)

  if (!resume) {
    return (
      <div className="flex items-center justify-center h-64 text-muted-foreground">
        请选择或新建一份简历
      </div>
    )
  }

  const updateSections = (sections: ResumeSection[]) => {
    updateResume({ ...resume, sections, meta: { ...resume.meta, updatedAt: new Date().toISOString() } })
  }

  const updateSection = (index: number, section: ResumeSection) => {
    const next = [...resume.sections]
    next[index] = section
    updateSections(next)
  }

  const renderSection = (section: ResumeSection, index: number) => {
    switch (section.kind) {
      case "basic":
        return <BasicSection fields={section.fields} onChange={(fields) => updateSection(index, { ...section, fields })} />
      case "education":
        return <EducationSection items={section.items} onChange={(items) => updateSection(index, { ...section, items })} />
      case "experience":
        return <ExperienceSection items={section.items} onChange={(items) => updateSection(index, { ...section, items })} />
      case "project":
        return <ProjectSection items={section.items} onChange={(items) => updateSection(index, { ...section, items })} />
      case "skill":
        return <SkillSection items={section.items} onChange={(items) => updateSection(index, { ...section, items })} />
      case "custom":
        return <CustomSection content={section.content} onChange={(content) => updateSection(index, { ...section, content })} />
    }
  }

  const addSection = (kind: ResumeSection["kind"]) => {
    const blank: Record<string, ResumeSection> = {
      basic: { kind: "basic", title: "基本信息", fields: { name: "", title: "", email: "", phone: "", location: "", links: [], summary: "" } },
      education: { kind: "education", title: "教育背景", items: [] },
      experience: { kind: "experience", title: "工作经历", items: [] },
      project: { kind: "project", title: "项目经历", items: [] },
      skill: { kind: "skill", title: "技能", items: [] },
      custom: { kind: "custom", title: "自定义", content: "" },
    }
    updateSections([...resume.sections, blank[kind]])
  }

  const removeSection = (index: number) => {
    updateSections(resume.sections.filter((_, i) => i !== index))
  }

  const moveSection = (from: number, to: number) => {
    const next = [...resume.sections]
    const [moved] = next.splice(from, 1)
    next.splice(to, 0, moved)
    updateSections(next)
  }

  return (
    <div className="space-y-4">
      {resume.sections.map((section, i) => (
        <SectionWrapper
          key={`${section.kind}-${i}`}
          title={section.title}
          onDelete={() => removeSection(i)}
          onMoveUp={i > 0 ? () => moveSection(i, i - 1) : undefined}
          onMoveDown={i < resume.sections.length - 1 ? () => moveSection(i, i + 1) : undefined}
        >
          {renderSection(section, i)}
        </SectionWrapper>
      ))}
      <div className="flex gap-2 flex-wrap">
        {(["experience", "education", "project", "skill", "custom"] as const).map(k => (
          <Button key={k} variant="outline" size="sm" onClick={() => addSection(k)}>
            <Plus className="size-3 mr-1" /> 添加{k === "experience" ? "经历" : k === "education" ? "教育" : k === "project" ? "项目" : k === "skill" ? "技能" : "自定义"}
          </Button>
        ))}
      </div>
    </div>
  )
}
```

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "feat: add editor components — all section editors, BulletEditor, EditorForm"
```

---

### Task 5: Templates and PDF Export

**Files:**
- Create: `src/components/template/index.ts`
- Create: `src/components/template/ClassicTemplate.tsx`
- Create: `src/components/template/ModernTemplate.tsx`
- Create: `src/components/template/MinimalTemplate.tsx`
- Create: `src/components/template/TemplatePreview.tsx`

**Interfaces:**
- Consumes: `Resume` type from types/resume.ts
- Produces:
  - `TEMPLATE_REGISTRY`: `{ id: string; name: string; component: ComponentType<{ resume: Resume }> }[]`
  - `TemplatePreview` — wraps selected template for print preview with switching controls

- [ ] **Step 1: Create Classic template**

`src/components/template/ClassicTemplate.tsx`:
```tsx
import type { Resume } from "@/types/resume"

export function ClassicTemplate({ resume }: { resume: Resume }) {
  const basic = resume.sections.find(s => s.kind === "basic")
  const experiences = resume.sections.filter(s => s.kind === "experience")
  const educations = resume.sections.filter(s => s.kind === "education")
  const projects = resume.sections.filter(s => s.kind === "project")
  const skills = resume.sections.filter(s => s.kind === "skill")

  return (
    <div className="max-w-[210mm] mx-auto bg-white p-8 font-sans text-sm leading-relaxed">
      {basic?.kind === "basic" && (
        <div className="text-center mb-6 border-b pb-4">
          <h1 className="text-2xl font-bold">{basic.fields.name}</h1>
          <p className="text-lg text-gray-600">{basic.fields.title}</p>
          <p className="text-xs text-gray-500 mt-1">
            {basic.fields.email} | {basic.fields.phone}
            {basic.fields.location ? ` | ${basic.fields.location}` : ""}
          </p>
          {basic.fields.summary && (
            <p className="text-xs mt-3 text-gray-700 max-w-xl mx-auto">{basic.fields.summary}</p>
          )}
        </div>
      )}

      {experiences.map(s => s.kind === "experience" && (
        <div key={s.title} className="mb-5">
          <h2 className="text-sm font-bold uppercase tracking-wider border-b mb-2">{s.title}</h2>
          {s.items.map(item => (
            <div key={item.id} className="mb-3">
              <div className="flex justify-between items-baseline">
                <span className="font-semibold">{item.company}</span>
                <span className="text-xs text-gray-500">{item.role}</span>
              </div>
              <p className="text-xs text-gray-500">{item.startDate} — {item.endDate}</p>
              <ul className="list-disc list-inside text-xs mt-1 space-y-0.5">
                {item.bullets.map((b, i) => <li key={i}>{b}</li>)}
              </ul>
            </div>
          ))}
        </div>
      ))}

      {educations.map(s => s.kind === "education" && (
        <div key={s.title} className="mb-5">
          <h2 className="text-sm font-bold uppercase tracking-wider border-b mb-2">{s.title}</h2>
          {s.items.map(item => (
            <div key={item.id} className="mb-2">
              <div className="flex justify-between"><span className="font-semibold">{item.school}</span><span className="text-xs text-gray-500">{item.degree} · {item.major}</span></div>
              <p className="text-xs text-gray-500">{item.startDate} — {item.endDate}</p>
              {item.highlights.length > 0 && (
                <ul className="list-disc list-inside text-xs mt-1">{item.highlights.map((h, i) => <li key={i}>{h}</li>)}</ul>
              )}
            </div>
          ))}
        </div>
      ))}

      {skills.map(s => s.kind === "skill" && (
        <div key={s.title} className="mb-5">
          <h2 className="text-sm font-bold uppercase tracking-wider border-b mb-2">{s.title}</h2>
          {s.items.map(skill => (
            <div key={skill.id} className="mb-1">
              <span className="font-semibold text-xs">{skill.category}:</span>{" "}
              <span className="text-xs">{skill.items.join(", ")}</span>
            </div>
          ))}
        </div>
      ))}

      {projects.map(s => s.kind === "project" && (
        <div key={s.title} className="mb-5">
          <h2 className="text-sm font-bold uppercase tracking-wider border-b mb-2">{s.title}</h2>
          {s.items.map(item => (
            <div key={item.id} className="mb-3">
              <div className="flex justify-between"><span className="font-semibold">{item.name}</span>{item.role && <span className="text-xs text-gray-500">{item.role}</span>}</div>
              {item.description && <p className="text-xs text-gray-700 mt-1">{item.description}</p>}
              <ul className="list-disc list-inside text-xs mt-1">{item.bullets.map((b, i) => <li key={i}>{b}</li>)}</ul>
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}
```

- [ ] **Step 2: Create Modern and Minimal templates**

`ModernTemplate.tsx` — similar structure but with left sidebar for skills, two-column layout. Use the same `Resume` props interface. Distinguish by:
- Left column (w-[30%]) with basic info, skills, links
- Right column (w-[70%]) with experience, education, projects
- Accent color on section headings

`MinimalTemplate.tsx` — extremely clean, single column, lots of whitespace, minimal borders, serif font.

Both templates should follow the same pattern: accept `Resume` props and return a styled div. Keep each under 100 lines by sharing helper components if needed.

- [ ] **Step 3: Create template registry**

`src/components/template/index.ts`:
```typescript
import type { ComponentType } from "react"
import type { Resume } from "@/types/resume"
import { ClassicTemplate } from "./ClassicTemplate"
import { ModernTemplate } from "./ModernTemplate"
import { MinimalTemplate } from "./MinimalTemplate"

export interface TemplateDef {
  id: string
  name: string
  component: ComponentType<{ resume: Resume }>
}

export const TEMPLATES: TemplateDef[] = [
  { id: "classic", name: "经典", component: ClassicTemplate },
  { id: "modern", name: "现代", component: ModernTemplate },
  { id: "minimal", name: "极简", component: MinimalTemplate },
]

export function getTemplate(id: string): TemplateDef | undefined {
  return TEMPLATES.find(t => t.id === id)
}
```

- [ ] **Step 4: Create TemplatePreview with switching**

`src/components/template/TemplatePreview.tsx`:
```tsx
import { useRef } from "react"
import { useReactToPrint } from "react-to-print"
import { Button } from "@/components/ui/button"
import { Printer } from "lucide-react"
import { TEMPLATES, getTemplate } from "./index"
import type { Resume } from "@/types/resume"

interface TemplatePreviewProps {
  resume: Resume
  templateId: string
  onTemplateChange: (id: string) => void
}

export function TemplatePreview({ resume, templateId, onTemplateChange }: TemplatePreviewProps) {
  const contentRef = useRef<HTMLDivElement>(null)
  const handlePrint = useReactToPrint({ contentRef })

  const Template = getTemplate(templateId)?.component ?? TEMPLATES[0].component

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          {TEMPLATES.map(t => (
            <Button key={t.id} variant={t.id === templateId ? "default" : "outline"} size="sm" onClick={() => onTemplateChange(t.id)}>
              {t.name}
            </Button>
          ))}
        </div>
        <Button size="sm" onClick={() => handlePrint()}>
          <Printer className="size-4 mr-1" /> 导出 PDF
        </Button>
      </div>
      <div ref={contentRef} className="border rounded-lg overflow-hidden shadow-sm">
        <Template resume={resume} />
      </div>
    </div>
  )
}
```

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: add templates — classic, modern, minimal; preview + PDF export"
```

---

### Task 6: Pages, Routing, and Layout

**Files:**
- Create: `src/components/layout/Sidebar.tsx`
- Create: `src/components/layout/AppLayout.tsx`
- Create: `src/pages/EditorPage.tsx`
- Create: `src/pages/PreviewPage.tsx`
- Create: `src/pages/SettingsPage.tsx`
- Modify: `src/App.tsx` (add routing)

**Interfaces:**
- Consumes: all editor components (Task 4), template preview (Task 5), stores (Task 2)
- Produces: working SPA with 3 routes: `/editor`, `/preview/:id`, `/settings`

- [ ] **Step 1: Create Layout**

`src/components/layout/AppLayout.tsx`:
```tsx
import { Outlet, Link, useLocation } from "react-router-dom"
import { FileText, Eye, Settings } from "lucide-react"

const NAV = [
  { to: "/editor", label: "编辑", icon: FileText },
  { to: "/preview", label: "预览", icon: Eye },
  { to: "/settings", label: "设置", icon: Settings },
]

export function AppLayout() {
  const { pathname } = useLocation()

  return (
    <div className="min-h-screen bg-background flex">
      <nav className="w-56 border-r bg-muted/30 p-4 flex flex-col gap-2">
        <h1 className="text-lg font-bold px-2 mb-4">Smart Resume</h1>
        {NAV.map(({ to, label, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors ${
              pathname.startsWith(to) ? "bg-primary text-primary-foreground" : "hover:bg-muted"
            }`}
          >
            <Icon className="size-4" /> {label}
          </Link>
        ))}
      </nav>
      <main className="flex-1 p-6 overflow-auto">
        <Outlet />
      </main>
    </div>
  )
}
```

- [ ] **Step 2: Create EditorPage**

`src/pages/EditorPage.tsx`:
```tsx
import { EditorForm } from "@/components/editor/EditorForm"
import { TemplatePreview } from "@/components/template/TemplatePreview"
import { useResumeStore } from "@/store/resume-store"
import { useSettingsStore } from "@/store/settings-store"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Plus, Search } from "lucide-react"

export function EditorPage() {
  const { resumes, currentId, setCurrent, addResume, deleteResume, duplicateResume } = useResumeStore()
  const templateId = useSettingsStore(s => s.templateId)
  const currentResume = resumes.find(r => r.id === currentId)

  const handleNew = () => {
    const id = crypto.randomUUID()
    addResume({
      id,
      name: "新简历",
      sections: [
        { kind: "basic", title: "基本信息", fields: { name: "", title: "", email: "", phone: "", location: "", links: [], summary: "" } },
        { kind: "experience", title: "工作经历", items: [] },
        { kind: "education", title: "教育背景", items: [] },
        { kind: "skill", title: "技能", items: [] },
      ],
      meta: { templateId: "classic", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    })
  }

  return (
    <div className="h-full flex gap-6">
      <div className="w-64 shrink-0 space-y-3">
        <Input placeholder="搜索简历..." className="mb-4" />
        <Button className="w-full" onClick={handleNew}><Plus className="size-4 mr-1" /> 新建简历</Button>
        <div className="space-y-1">
          {resumes.map(r => (
            <div
              key={r.id}
              className={`px-3 py-2 rounded-md cursor-pointer text-sm flex justify-between items-center ${
                r.id === currentId ? "bg-primary/10 text-primary" : "hover:bg-muted"
              }`}
              onClick={() => setCurrent(r.id)}
            >
              <span className="truncate">{r.name}</span>
              <span className="text-xs text-muted-foreground">{new Date(r.meta.updatedAt).toLocaleDateString()}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="flex-1 min-w-0 space-y-4">
        {currentResume && (
          <div className="flex items-center gap-2 mb-4">
            <Input
              value={currentResume.name}
              onChange={(e) => {
                const updated = { ...currentResume, name: e.target.value, meta: { ...currentResume.meta, updatedAt: new Date().toISOString() } }
                useResumeStore.getState().updateResume(updated)
              }}
              className="text-lg font-bold w-auto max-w-xs"
            />
            <Button variant="outline" size="sm" onClick={() => duplicateResume(currentResume.id, `${currentResume.name} (副本)`)}>复制</Button>
            <Button variant="destructive" size="sm" onClick={() => { deleteResume(currentResume.id) }}>删除</Button>
          </div>
        )}
        <div className="grid grid-cols-2 gap-6">
          <div className="overflow-auto max-h-[calc(100vh-8rem)]">
            <EditorForm />
          </div>
          <div className="overflow-auto max-h-[calc(100vh-8rem)] sticky top-0">
            {currentResume && (
              <TemplatePreview
                resume={currentResume}
                templateId={currentResume.meta.templateId}
                onTemplateChange={(id) => {
                  useSettingsStore.getState().setTemplateId(id)
                  useResumeStore.getState().updateResume({ ...currentResume, meta: { ...currentResume.meta, templateId: id } })
                }}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Create PreviewPage**

`src/pages/PreviewPage.tsx`:
```tsx
import { useResumeStore } from "@/store/resume-store"
import { TemplatePreview } from "@/components/template/TemplatePreview"
import { useSettingsStore } from "@/store/settings-store"

export function PreviewPage() {
  const resumes = useResumeStore(s => s.resumes)
  const templateId = useSettingsStore(s => s.templateId)
  const setTemplateId = useSettingsStore(s => s.setTemplateId)
  const currentId = useResumeStore(s => s.currentId)
  const resume = resumes.find(r => r.id === currentId) ?? resumes[0]

  if (!resume) return <div className="text-center text-muted-foreground mt-20">暂无简历</div>

  return (
    <div className="max-w-4xl mx-auto">
      <TemplatePreview resume={resume} templateId={templateId} onTemplateChange={setTemplateId} />
    </div>
  )
}
```

- [ ] **Step 4: Create SettingsPage**

`src/pages/SettingsPage.tsx`:
```tsx
import { useSettingsStore } from "@/store/settings-store"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { registry } from "@/ai"

export function SettingsPage() {
  const { provider, model, temperature, apiKeys, setApiKey, setProvider, setModel, setTemperature } = useSettingsStore()

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <Card>
        <CardHeader><CardTitle>AI 提供商</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>提供商</Label>
            <Select value={provider} onValueChange={setProvider}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {registry.list().map(p => (
                  <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>模型</Label>
            <Input value={model} onChange={(e) => setModel(e.target.value)} placeholder="gpt-4o" />
          </div>
          <div>
            <Label>API Key</Label>
            <Input
              type="password"
              value={apiKeys[provider] ?? ""}
              onChange={(e) => setApiKey(provider, e.target.value)}
              placeholder="sk-..."
            />
          </div>
          <div>
            <Label>温度 ({temperature})</Label>
            <Input type="range" min={0} max={2} step={0.1} value={temperature} onChange={(e) => setTemperature(Number(e.target.value))} />
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
```

- [ ] **Step 5: Wire up routing in App.tsx**

`src/App.tsx`:
```tsx
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom"
import { useEffect } from "react"
import { AppLayout } from "./components/layout/AppLayout"
import { EditorPage } from "./pages/EditorPage"
import { PreviewPage } from "./pages/PreviewPage"
import { SettingsPage } from "./pages/SettingsPage"
import { useResumeStore } from "./store/resume-store"
import { useSettingsStore } from "./store/settings-store"

function HydrateGate({ children }: { children: React.ReactNode }) {
  const hydrateResumes = useResumeStore(s => s.hydrate)
  const hydrateSettings = useSettingsStore(s => s.hydrate)
  const hydrated = useSettingsStore(s => s.hydrated)

  useEffect(() => {
    hydrateResumes()
    hydrateSettings()
  }, [hydrateResumes, hydrateSettings])

  if (!hydrated) return <div className="p-8">Loading...</div>
  return <>{children}</>
}

export default function App() {
  return (
    <BrowserRouter>
      <HydrateGate>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/editor" element={<EditorPage />} />
            <Route path="/preview" element={<PreviewPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/editor" replace />} />
          </Route>
        </Routes>
      </HydrateGate>
    </BrowserRouter>
  )
}
```

Update `src/main.tsx`:
```tsx
import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import App from "./App"
import "./index.css"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
)
```

- [ ] **Step 6: Verify dev server works**

```bash
npm run dev
```

Open browser to `http://localhost:5173` — should redirect to `/editor`, show the layout, and render the editor page.

- [ ] **Step 7: Commit**

```bash
git add -A && git commit -m "feat: add pages, routing, and app layout"
```

---

### Task 7: Import/Export, AI Integration, and Polish

**Files:**
- Create: `src/lib/import-export.ts`
- Create: `src/lib/import-export.test.ts`
- Create: `src/components/editor/AIActionButton.tsx`
- Modify: `src/pages/EditorPage.tsx` (add AI flows)
- Modify: `src/pages/SettingsPage.tsx` (add import/export buttons)
- Modify: `src/App.tsx` (add error boundary, beforeunload, toast)

**Interfaces:**
- Consumes: types, db, stores, editor components
- Produces:
  - `exportResumeToFile(resume: Resume): void`
  - `importResumeFromFile(): Promise<Resume | null>`
  - `exportAllToFile(): void`
  - Error boundary wrapper
  - `beforeunload` protection
  - AI action button wired to all editors

- [ ] **Step 1: Create import/export utilities**

`src/lib/import-export.ts`:
```typescript
import type { Resume } from "@/types/resume"
import { ResumeSchema } from "@/types/resume"

export function exportResumeToFile(resume: Resume) {
  const blob = new Blob([JSON.stringify(resume, null, 2)], { type: "application/json" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = `${resume.name}.json`
  a.click()
  URL.revokeObjectURL(url)
}

export function exportAllToFile(resumes: Resume[]) {
  const blob = new Blob([JSON.stringify({ version: 1, resumes }, null, 2)], { type: "application/json" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = `smart-resume-backup.json`
  a.click()
  URL.revokeObjectURL(url)
}

export function validateImportedResume(data: unknown): data is Resume {
  return ResumeSchema.safeParse(data).success
}

export function importResumeFromFile(): Promise<Resume | null> {
  return new Promise((resolve) => {
    const input = document.createElement("input")
    input.type = "file"
    input.accept = ".json"
    input.onchange = async () => {
      const file = input.files?.[0]
      if (!file) { resolve(null); return }
      try {
        const text = await file.text()
        const data = JSON.parse(text)
        if (validateImportedResume(data)) {
          resolve(data)
        } else {
          resolve(null)
        }
      } catch {
        resolve(null)
      }
    }
    input.click()
  })
}
```

- [ ] **Step 2: Write import/export test**

`src/lib/import-export.test.ts`:
```typescript
import { describe, it, expect } from "vitest"
import { validateImportedResume } from "./import-export"

describe("validateImportedResume", () => {
  it("rejects non-object", () => {
    expect(validateImportedResume(null)).toBe(false)
    expect(validateImportedResume("string")).toBe(false)
  })

  it("rejects missing fields", () => {
    expect(validateImportedResume({})).toBe(false)
  })

  it("accepts valid resume", () => {
    const data = {
      id: "1",
      name: "Test",
      sections: [{ kind: "basic", title: "X", fields: { name: "A", title: "B", email: "a@b.com", phone: "1", links: [] } }],
      meta: { templateId: "classic", createdAt: "2026-01-01", updatedAt: "2026-01-01" },
    }
    expect(validateImportedResume(data)).toBe(true)
  })
})
```

- [ ] **Step 3: Create RewriteDialog component**

`src/components/editor/RewriteDialog.tsx`:
```tsx
import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { useAIStore } from "@/store/ai-store"
import { Loader2 } from "lucide-react"

interface RewriteDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  original: string
  context?: string
  promptBuilder: (text: string) => string
  onAccept: (rewritten: string) => void
}

export function RewriteDialog({ open, onOpenChange, original, context, promptBuilder, onAccept }: RewriteDialogProps) {
  const [aiResult, setAIResult] = useState("")
  const streamChat = useAIStore(s => s.streamChat)
  const streaming = useAIStore(s => s.streaming)
  const error = useAIStore(s => s.error)
  const [edited, setEdited] = useState("")

  useEffect(() => {
    if (!open) { setAIResult(""); setEdited(""); return }
    setEdited("")
    setAIResult("")
    let result = ""
    ;(async () => {
      for await (const chunk of streamChat(promptBuilder(original))) {
        result += chunk
        setAIResult(result)
      }
    })()
  }, [open, original, promptBuilder, streamChat])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader><DialogTitle>AI 优化</DialogTitle></DialogHeader>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-xs font-semibold text-muted-foreground mb-2">原始内容</p>
            <Textarea readOnly value={original} className="min-h-[200px] text-sm bg-muted" />
          </div>
          <div>
            <p className="text-xs font-semibold text-muted-foreground mb-2">AI 生成结果</p>
            <Textarea
              value={edited || aiResult}
              onChange={(e) => setEdited(e.target.value)}
              className="min-h-[200px] text-sm"
              placeholder={streaming ? "生成中..." : error || ""}
            />
          </div>
        </div>
        <DialogFooter className="gap-2">
          <span className="text-xs text-muted-foreground flex-1">{streaming ? "AI 生成中..." : error ? "生成出错" : "可直接编辑 AI 结果后接受"}</span>
          <Button variant="outline" onClick={() => onOpenChange(false)}>取消</Button>
          <Button onClick={() => { onAccept(edited || aiResult); onOpenChange(false) }} disabled={!(edited || aiResult)}>接受</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
```

- [ ] **Step 4: Wire AI rewrite into ExperienceSection and ProjectSection**

Add `RewriteDialog` usage to `EditorPage`. The EditorPage component passes an `onAIRewrite` callback to sections that opens the dialog:

```tsx
// Inside EditorPage, add state and handler
const [rewriteTarget, setRewriteTarget] = useState<{
  sectionIndex: number; itemIndex: number; bulletIndex: number; original: string
} | null>(null)

// Pass this to each section that supports AI rewrite:
const handleAIRewrite = (sectionIndex: number, itemIndex: number, bulletIndex: number, original: string) => {
  setRewriteTarget({ sectionIndex, itemIndex, bulletIndex, original })
}

// Add to the renderSection function — pass onAIRewrite to experience and project sections
case "experience":
  return <ExperienceSection
    items={section.items}
    onChange={(items) => updateSection(index, { ...section, items })}
    onAIRewrite={(itemIndex, bulletIndex) => {
      const item = section.items[itemIndex] as { bullets: string[] }
      handleAIRewrite(index, itemIndex, bulletIndex, item.bullets[bulletIndex])
    }}
  />

// At the bottom of EditorPage JSX, add the dialog:
{rewriteTarget && (
  <RewriteDialog
    open={!!rewriteTarget}
    onOpenChange={(open) => { if (!open) setRewriteTarget(null) }}
    original={rewriteTarget.original}
    promptBuilder={(text) => `你是一个简历优化助手。请用 STAR 法则改写以下简历要点：\n\n${text}\n\n直接输出改写结果。`}
    onAccept={(rewritten) => {
      const resume = useResumeStore.getState().resumes.find(r => r.id === useResumeStore.getState().currentId)
      if (!resume) return
      const section = resume.sections[rewriteTarget.sectionIndex]
      if (section.kind === "experience" || section.kind === "project") {
        const items = [...section.items] as ({ bullets: string[] } & Record<string, unknown>)[]
        items[rewriteTarget.itemIndex] = { ...items[rewriteTarget.itemIndex], bullets: items[rewriteTarget.itemIndex].bullets.map((b, i) => i === rewriteTarget.bulletIndex ? rewritten : b) }
        const newSections = [...resume.sections]
        newSections[rewriteTarget.sectionIndex] = { ...section, items }
        useResumeStore.getState().updateResume({ ...resume, sections: newSections, meta: { ...resume.meta, updatedAt: new Date().toISOString() } })
      }
      setRewriteTarget(null)
    }}
  />
)}
```

- [ ] **Step 5: Create AI action button**

`src/components/editor/AIActionButton.tsx`:
```tsx
import { Button } from "@/components/ui/button"
import { Sparkles, Loader2 } from "lucide-react"
import { useAIStore } from "@/store/ai-store"

interface AIActionButtonProps {
  label?: string
  onClick: () => void
}

export function AIActionButton({ label = "AI 优化", onClick }: AIActionButtonProps) {
  const streaming = useAIStore(s => s.streaming)

  return (
    <Button variant="outline" size="sm" onClick={onClick} disabled={streaming}>
      {streaming ? <Loader2 className="size-3 mr-1 animate-spin" /> : <Sparkles className="size-3 mr-1" />}
      {streaming ? "生成中..." : label}
    </Button>
  )
}
```

- [ ] **Step 6: Add import/export buttons and toast to SettingsPage**

Install sonner for toast:
```bash
npx shadcn@latest add sonner
```

Update `src/pages/SettingsPage.tsx` — add import/export and toast:
```tsx
import { exportAllToFile, importResumeFromFile } from "@/lib/import-export"
import { toast } from "sonner"

export function SettingsPage() {
  const resumes = useResumeStore(s => s.resumes)
  const addResume = useResumeStore(s => s.addResume)
  // ...existing SettingsPage code...

  const handleImport = async () => {
    const r = await importResumeFromFile()
    if (r) {
      await addResume({ ...r, id: crypto.randomUUID() })
      toast.success("导入成功")
    } else {
      toast.error("文件格式有误，请检查文件")
    }
  }

  return (
    <div className="max-w-lg mx-auto space-y-6">
      {/* existing AI settings Card */}
      <Card>
        <CardHeader><CardTitle>数据管理</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          <Button className="w-full" variant="outline" onClick={() => exportAllToFile(resumes)}>导出全部简历</Button>
          <Button className="w-full" variant="outline" onClick={handleImport}>导入简历</Button>
        </CardContent>
      </Card>
    </div>
  )
}
```

Add `<Toaster />` in `src/App.tsx`:
```tsx
import { Toaster } from "sonner"
// Inside the HydrateGate return:
<Toaster position="top-center" />
```

- [ ] **Step 7: Add auto-save hook**

Create `src/hooks/useAutoSave.ts`:
```typescript
import { useEffect, useRef } from "react"

export function useAutoSave(save: () => void, intervalMs = 30000) {
  const saveRef = useRef(save)
  saveRef.current = save

  useEffect(() => {
    const id = setInterval(() => saveRef.current(), intervalMs)
    return () => clearInterval(id)
  }, [intervalMs])
}
```

In `src/pages/EditorPage.tsx`, add the hook:
```typescript
import { useAutoSave } from "@/hooks/useAutoSave"

// Inside EditorPage, after state declarations:
const currentResume = resumes.find(r => r.id === currentId)
useAutoSave(() => {
  if (currentResume) {
    useResumeStore.getState().updateResume(currentResume)
  }
})
```

- [ ] **Step 8: Add ErrorBoundary and beforeunload protection**

`src/components/ErrorBoundary.tsx`:
```tsx
import { Component, type ReactNode, type ErrorInfo } from "react"
import { Button } from "@/components/ui/button"

interface Props { children: ReactNode }
interface State { hasError: boolean }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("App error:", error, info)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center min-h-screen gap-4">
          <h1 className="text-xl font-bold">出错了</h1>
          <p className="text-muted-foreground">应用遇到了意外错误，请刷新页面重试</p>
          <Button onClick={() => { this.setState({ hasError: false }); window.location.reload() }}>刷新页面</Button>
        </div>
      )
    }
    return this.props.children
  }
}
```

In `src/App.tsx`, wrap with ErrorBoundary and add beforeunload:

```tsx
useEffect(() => {
  const handler = (e: BeforeUnloadEvent) => {
    // Only prompt if there are unsaved changes (track with a dirty flag)
    e.preventDefault()
  }
  window.addEventListener("beforeunload", handler)
  return () => window.removeEventListener("beforeunload", handler)
}, [])
```

- [ ] **Step 9: Run all tests**

```bash
npx vitest run
```

Expected: all existing tests pass, new import/export tests pass.

- [ ] **Step 10: Final commit**

```bash
git add -A && git commit -m "feat: add import/export, AI integration, error handling, polish"
```
