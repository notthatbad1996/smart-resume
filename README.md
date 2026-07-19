<p xmlns="http://www.w3.org/1999/xhtml" align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://img.shields.io/badge/Smart_Resume-AI_求职教练-6C63FF?style=for-the-badge&amp;logo=openai&amp;logoColor=white&amp;labelColor=1a1a2e">
    <img alt="Smart Resume" src="https://img.shields.io/badge/Smart_Resume-AI_求职教练-6C63FF?style=for-the-badge&amp;logo=openai&amp;logoColor=white&amp;labelColor=f0f0ff">
  </picture>
</p>

<p xmlns="http://www.w3.org/1999/xhtml" align="center">
  <b>AI 驱动的智能简历制作与求职指导工具</b><br>
  本地优先 · 隐私安全 · 开箱即用
</p>

<p xmlns="http://www.w3.org/1999/xhtml" align="center">
  <a href="https://react.dev"><img src="https://img.shields.io/badge/React-19-61DAFB?logo=react" alt="React 19"></a>
  <a href="https://www.typescriptlang.org"><img src="https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript" alt="TypeScript"></a>
  <a href="https://vite.dev"><img src="https://img.shields.io/badge/Vite-8-646CFF?logo=vite" alt="Vite"></a>
  <a href="https://tailwindcss.com"><img src="https://img.shields.io/badge/Tailwind-4-06B6D4?logo=tailwindcss" alt="Tailwind CSS"></a>
  <a href="https://zustand-demo.pmnd.rs"><img src="https://img.shields.io/badge/Zustand-gray?logo=react" alt="Zustand"></a>
  <br>
  <a href="https://dexie.org"><img src="https://img.shields.io/badge/IndexedDB-Dexie.js-00B4D8" alt="Dexie.js"></a>
  <a href="https://vitest.dev"><img src="https://img.shields.io/badge/Vitest-6-6B9F3A?logo=vitest" alt="Vitest"></a>
  <a href="https://biomejs.dev"><img src="https://img.shields.io/badge/Biome-60A5FA?logo=biome" alt="Biome"></a>
  <img src="https://img.shields.io/badge/license-MIT-green" alt="MIT License">
</p>

---

## 特性

<table>
<tr>
<td width="50%">

**📝 简历管理**
- 创建、编辑、复制、删除、搜索多份简历
- 基本信息 / 工作经历 / 教育背景 / 项目经验 / 技能标签 / 自定义区块
- 3 套专业模板（经典 / 现代 / 简约），实时预览
- PDF 导出（react-to-print）
- JSON 导入 / 导出（单份 / 批量备份）
- 拖拽排序（react-dnd）
- 自动保存（每 30 秒 + 防抖持久化）

</td>
<td width="50%">

**🤖 AI 求职教练**
- ✍️ **智能改写**：STAR 法则 / 量化成果 / 精简 / 书面化 / 翻译英文（5 种模式）
- 📊 **简历诊断**：20 条评分规则，4 个维度（完整性 / 质量 / 量化 / 关键词），0-100 健康分
- 🎯 **JD 匹配**：解析岗位描述，生成匹配度、优势、短板、修改建议
- ⚡ **一键定制**：根据岗位描述自动生成针对性版本
- 💬 **AI 对话**：像资深 HR 一样深度分析简历，提供求职建议

</td>
</tr>
</table>

**🔒 隐私优先**
- 所有数据存储在浏览器本地（IndexedDB + localStorage）
- AI API Key 仅存本地，不上传任何服务器
- LLM 调用经本地代理转发，避免 CORS 限制

**⌨️ 快捷键**
| 按键 | 功能 |
|------|------|
| `Cmd+S` | 保存 |
| `Cmd+Z` / `Cmd+Shift+Z` | 撤销 / 重做 |
| `Cmd+K` | 命令面板 |
| `Cmd+N` | 新建简历 |
| `Cmd+P` | 导出 PDF |
| `Cmd+.` | AI 教练 |
| `Cmd+/` | 预览 |

**🌙 暗色模式** · **撤销/重做历史** · **新手引导** · **仪表盘总览**

## 快速开始

```bash
# 安装依赖
pnpm install

# 启动开发服务器
pnpm dev

# 构建生产版本
pnpm build

# 预览构建结果
pnpm preview
```

### LLM 代理配置

> 浏览器直接请求 LLM API 会被 CORS 拦截。本项目通过相对路径 `/llm/<path>` 转发请求。

**开发环境**（Vite proxy，开箱即用）：
在开发环境下，Vite 自动将 `/llm/` 请求代理到你的 LLM API 端点，无需额外配置。

**生产部署**（需要代理服务器）：

<details>
<summary>点击展开生产部署方式</summary>

**方式一：Node + Express**

```bash
# 安装依赖
pnpm add express express-http-proxy

# 启动代理
node server/proxy.js
# 访问 http://localhost:8787
```

**方式二：Nginx 反代**

```nginx
location /llm/ {
  proxy_pass $http_x_baseurl/;
  proxy_set_header Host $proxy_host;
  proxy_buffering off;   # SSE 流式响应必须关闭
  proxy_cache off;
  proxy_read_timeout 300s;
}
```

**方式三：Cloudflare Worker**

参见 `server/worker.ts`。

</details>

### 支持的 AI 服务

项目兼容任何 **OpenAI 兼容格式** 的 API 服务：
- OpenAI (GPT-4o, o3-mini 等)
- Anthropic (Claude 系列)
- DeepSeek
- 智谱 GLM
- 通义千问
- 本地模型（Ollama / vLLM / LLaMA.cpp 等）

在应用设置中配置你的 API Key 和 Base URL 即可。

## 运行测试

```bash
pnpm test          # 单次运行
pnpm test:watch    # 监视模式
pnpm test -- --coverage   # 覆盖率报告
```

## 项目结构

```
src/
├── ai/              # AI 服务层（Provider 注册 / 提示词 / 流式调用）
├── components/      # 通用组件
│   ├── ai/          # AI 浮窗 / 对话面板
│   ├── app/         # 共享 UI（健康分 / 差异对比 / 空状态）
│   ├── dashboard/   # 仪表盘（生成对话框 / 对比 / 动态）
│   ├── editor/      # 编辑器（区块编辑器 / AI 工具栏 / 预览）
│   ├── layout/      # 布局（导航 / 主题切换 / 命令面板）
│   ├── template/    # 3 套简历模板（经典 / 现代 / 简约）
│   └── ui/          # 基础 UI 组件（Base UI + shadcn）
├── data/            # 预设模板（12 个职业预设）
├── db/              # IndexedDB 持久化层（Dexie.js）
├── hooks/           # 自定义 Hooks
├── lib/             # 工具函数（评分引擎 / 导入导出 / 快捷键）
├── pages/           # 页面（仪表盘 / 编辑器 / 预览 / 设置）
├── store/           # 状态管理（Zustand，10 个 Store）
└── types/           # TypeScript 类型 + Zod Schema
server/              # 生产环境 LLM 代理（Express / Cloudflare Worker）
```

## 技术栈

| 类别 | 技术 |
|------|------|
| **框架** | React 19 + TypeScript 5.9 |
| **构建** | Vite 8 |
| **样式** | Tailwind CSS 4 + clsx + tailwind-merge |
| **组件** | Base UI + Radix UI + shadcn/ui |
| **状态** | Zustand + zustand-computed |
| **路由** | React Router 7 |
| **表单** | React Hook Form + Zod 4 |
| **数据库** | Dexie.js (IndexedDB) |
| **测试** | Vitest + Testing Library |
| **代码质量** | Biome |
| **图标** | Lucide React |
| **日期** | date-fns |
| **拖拽** | react-dnd |
| **PDF** | react-to-print |
| **通知** | sonner |

## 贡献

欢迎通过 Issue 和 Pull Request 贡献代码。

## 许可

[MIT](LICENSE)
