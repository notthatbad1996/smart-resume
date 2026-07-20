# GitHub Pages Deployment Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add GitHub Actions workflow to build and deploy the frontend to GitHub Pages on tag creation.

**Architecture:** The project is a Vite + React SPA with static output in `dist/`. Deploying to GitHub Pages requires: (1) configuring `base` in vite.config.ts for the repo path, (2) creating a GitHub Actions workflow triggered by tag pushes, (3) using official `actions/upload-pages-artifact` + `actions/deploy-pages` steps.

**Tech Stack:** Vite, GitHub Actions (`actions/configure-pages`, `actions/upload-pages-artifact`, `actions/deploy-pages`), pnpm

## Global Constraints

- Workflow triggers only on tag creation (e.g., `v*`)
- Use official GitHub Pages Actions (no third-party deploy actions)
- pnpm as package manager
- Build command: `pnpm build`

---
### Task 1: Configure GitHub Pages base path in vite.config.ts

**Files:**
- Modify: `vite.config.ts`

- [ ] **Step 1: Set `base` for GitHub Pages**

GitHub Pages project sites serve content at `/<repo-name>/`. Add a `base` configuration that reads from the `GITHUB_REPOSITORY` env var (set automatically by GitHub Actions) to determine the correct base path.

Edit `vite.config.ts`:

```typescript
export default defineConfig({
  base: process.env.GITHUB_REPOSITORY
    ? `/${process.env.GITHUB_REPOSITORY.split("/")[1]}/`
    : "/",
  plugins: [react(), tailwindcss(), llmProxyPlugin()],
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

- [ ] **Step 2: Verify the build still works**

Run: `pnpm build`
Expected: Build succeeds, output in `dist/`

- [ ] **Step 3: Commit**

```bash
git add vite.config.ts
git commit -m "feat: add GitHub Pages base path configuration"
```

### Task 2: Create GitHub Actions deployment workflow

**Files:**
- Create: `.github/workflows/deploy-pages.yml`

- [ ] **Step 1: Write the workflow**

Create `.github/workflows/deploy-pages.yml`:

```yaml
name: Deploy to GitHub Pages

on:
  push:
    tags:
      - '*'

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: "pages"
  cancel-in-progress: true

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Setup pnpm
        uses: pnpm/action-setup@v4
        with:
          version: latest

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: pnpm

      - name: Setup Pages
        uses: actions/configure-pages@v5

      - name: Install dependencies
        run: pnpm install

      - name: Build
        run: pnpm build

      - name: Upload artifact
        uses: actions/upload-pages-artifact@v3
        with:
          path: dist

  deploy:
    runs-on: ubuntu-latest
    needs: build
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - name: Deploy to GitHub Pages
        id: deployment
        uses: actions/deploy-pages@v4
```

- [ ] **Step 2: Verify workflow syntax is valid**

Run: `ls .github/workflows/`
Expected: `deploy-pages.yml` exists

- [ ] **Step 3: Commit**

```bash
git add .github/workflows/deploy-pages.yml
git commit -m "feat: add GitHub Actions workflow to deploy to GitHub Pages on tag"
```
