import js from "@eslint/js"
import globals from "globals"
import reactHooks from "eslint-plugin-react-hooks"
import reactRefresh from "eslint-plugin-react-refresh"
import tseslint from "typescript-eslint"
import { defineConfig, globalIgnores } from "eslint/config"

export default defineConfig([
  globalIgnores(["dist", "server", "node_modules"]),
  {
    files: ["**/*.{ts,tsx}"],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2022,
      globals: globals.browser,
    },
    rules: {
      // 允许显式标记的未使用变量 (前缀 _)
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
        },
      ],
      // 存量代码有少量 as any (评分引擎等), 先警告不阻断, 后续逐步收敛
      "@typescript-eslint/no-explicit-any": "warn",
      // 代码里用 catch {} 静默降级是有意为之 (如 theme-store 读 localStorage)
      "no-empty": ["error", { allowEmptyCatch: true }],
      // 弹窗打开时重置内部状态是合法模式 (command-palette / onboarding), 降警告后续收敛
      "react-hooks/set-state-in-effect": "warn",
      // react-dnd 官方 ref 组合写法 drag(drop(ref)) 会被误报, 降警告
      "react-hooks/refs": "warn",
      // react-dnd 的 ref 变量修改也在渲染期, 与 immutability 规则冲突
      "react-hooks/immutability": "warn",
      // 组件文件混出工具函数 (shouldShowOnboarding 等), 降警告后续拆分
      "react-refresh/only-export-components": ["warn", { allowConstantExport: true }],
    },
  },
])
