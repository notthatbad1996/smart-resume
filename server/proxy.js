import express from "express"
import proxy from "express-http-proxy"
import path from "node:path"
import { fileURLToPath } from "node:url"

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const app = express()
const PORT = process.env.PORT ?? 8787

// 允许流式(SSE) - 不压缩
app.use(
  "/llm",
  proxy("https://api.openai.com", {
    proxyReqPathResolver: (req) => {
      const base = req.headers["x-baseurl"]
      const baseUrl = (typeof base === "string" && base ? base : "https://api.openai.com/v1").replace(
        /\/$/,
        "",
      )
      // 透传除 X-BaseURL 外的头,移到上游真实 endpoint
      const sub = req.url.startsWith("/") ? req.url : `/${req.url}`
      return `${baseUrl}${sub.replace(/^\/llm/, "")}`
    },
    proxyReqOptDecorator: (proxyReqOpts) => {
      delete proxyReqOpts.headers?.["x-baseurl"]
      return proxyReqOpts
    },
    proxyReqBodyDecorator: (bodyContent) => bodyContent,
  }),
)

// 静态文件
app.use(express.static(path.resolve(__dirname, "../dist")))

app.get("*", (_req, res) => {
  res.sendFile(path.resolve(__dirname, "../dist/index.html"))
})

app.listen(PORT, () => {
  console.log(`Smart Resume prod server on http://localhost:${PORT}`)
})