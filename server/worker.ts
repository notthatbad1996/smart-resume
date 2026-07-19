/**
 * Cloudflare Worker 版 LLM 反向代理
 * 兼容前端相对路径 /llm/<path> + X-BaseURL 头
 * 部署:wrangler deploy
 */
export default {
  async fetch(req: Request): Promise<Response> {
    const url = new URL(req.url)
    if (!url.pathname.startsWith("/llm")) {
      return new Response("Not Found", { status: 404 })
    }

    const baseURL = req.headers.get("X-BaseURL") ?? "https://api.openai.com/v1"
    const target = (baseURL.replace(/\/$/, "") + url.pathname).replace(/^\/llm/, "")
    const targetUrl = new URL(target)

    // 复制请求体和头,剔除 X-BaseURL
    const headers = new Headers(req.headers)
    headers.delete("X-BaseURL")

    const upstream = await fetch(targetUrl, {
      method: req.method,
      headers,
      body: req.method === "GET" || req.method === "HEAD" ? undefined : req.body,
    })

    return new Response(upstream.body, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: {
        "Content-Type": upstream.headers.get("Content-Type") ?? "application/json",
      },
    })
  },
} as ExportedHandler