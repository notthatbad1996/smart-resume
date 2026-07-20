import path from "node:path"
import { fileURLToPath } from "node:url"
import { defineConfig } from "vitest/config"
import react from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"
import type { IncomingMessage, ServerResponse } from "node:http"

const __dirname = path.dirname(fileURLToPath(import.meta.url))

/**
 * LLM proxy plugin
 *
 * 把前端 /llm/<path> 按 X-BaseURL 头转发到真实 LLM API,
 * 避免浏览器跨域。开发 / 生产两用:
 *   - dev: 走 Vite middleware + fetch
 *   - prod: 用 server/proxy.js (Express) 或 nginx
 *
 * 工作方式:
 *   1. 前端 fetch("/llm/chat/completions", { headers: { "X-BaseURL": "https://api.openai.com/v1", ... } })
 *   2. 本 plugin 收到请求,读 X-BaseURL 确定上游
 *   3. 用 Node fetch 转发,流式回吐 SSE
 */
function llmProxyPlugin() {
  return {
    name: "llm-proxy",
    configureServer(server: {
      middlewares: {
        use: (path: string, handler: (req: IncomingMessage, res: ServerResponse, next: () => void) => void) => void
      }
    }) {
      server.middlewares.use("/llm", async (req: IncomingMessage, res: ServerResponse) => {
        const xBase = req.headers["x-baseurl"]
        const targetBase = (
          typeof xBase === "string" && xBase.trim() ? xBase.trim() : "https://api.openai.com/v1"
        ).replace(/\/$/, "")
        const targetPath = (req.url ?? "").replace(/^\/llm/, "") || "/"
        const targetUrl = `${targetBase}${targetPath}`

        try {
          // 从 rawHeaders 读取所有请求头,去掉 host/x-baseurl
          const headers: Record<string, string> = {}
          const skip = new Set(["host", "x-baseurl", "content-length", "transfer-encoding"])
          for (let i = 0; i < (req.rawHeaders?.length ?? 0); i += 2) {
            const k = req.rawHeaders?.[i]?.toLowerCase()
            const v = req.rawHeaders?.[i + 1]
            if (k && v && !skip.has(k)) headers[k] = v
          }

          // 收集请求体
          const bodyBuf = await new Promise<Buffer | null>((resolve) => {
            if (req.method === "GET" || req.method === "HEAD") return resolve(null)
            const chunks: Buffer[] = []
            req.on("data", (c: Buffer) => chunks.push(c))
            req.on("end", () => resolve(chunks.length > 0 ? Buffer.concat(chunks) : null))
          })

          const upstream = await fetch(targetUrl, {
            method: req.method ?? "POST",
            headers,
            body: bodyBuf ?? null,
            signal: AbortSignal.timeout(120_000),
          })

          res.statusCode = upstream.status
          upstream.headers.forEach((v, k) => {
            if (!skip.has(k)) res.setHeader(k, v)
          })

          // 流式回吐(SSE)
          if (upstream.body) {
            const reader = upstream.body.getReader()
            const pump = () => {
              reader.read().then(({ done, value }) => {
                if (done) { res.end(); return }
                res.write(value)
                pump()
              }).catch(() => { res.end() })
            }
            pump()
          } else {
            res.end(await upstream.text())
          }
        } catch (e) {
          res.statusCode = 502
          res.setHeader("content-type", "text/plain; charset=utf-8")
          res.end(`LLM proxy error: ${(e as Error).message}`)
        }
      })
    },
  }
}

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