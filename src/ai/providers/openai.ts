import type { AIProvider, ChatRequest } from "../provider"

const DEFAULT_BASE_URL = "https://api.openai.com/v1"
// 走相对路径 /llm/<path>,由 Vite proxy 或生产环境的反向代理转发到真实端点,
// 用自定义 header X-BaseURL 携带上游地址,避免浏览器跨域。
const PROXY_PREFIX = "/llm"

function resolveBaseUrl(reqBaseUrl?: string): string {
  return (reqBaseUrl || DEFAULT_BASE_URL).replace(/\/$/, "")
}

export const openai: AIProvider = {
  id: "openai",
  name: "OpenAI",
  defaultBaseUrl: DEFAULT_BASE_URL,
  async chatStream(req: ChatRequest): Promise<ReadableStream<string>> {
    const { model, messages, temperature, maxTokens, signal, apiKey } = req
    const baseUrl = resolveBaseUrl(req.baseUrl)
    const resp = await fetch(`${PROXY_PREFIX}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
        "X-BaseURL": baseUrl,
      },
      body: JSON.stringify({
        model,
        messages,
        temperature,
        max_tokens: maxTokens,
        stream: true,
      }),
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
            } catch {
              /* skip malformed chunk */
            }
          }
        }
        controller.close()
      },
    })
  },
  async validateKey(key: string, baseUrl?: string): Promise<boolean> {
    try {
      const resp = await fetch(`${PROXY_PREFIX}/models`, {
        headers: {
          Authorization: `Bearer ${key}`,
          "X-BaseURL": resolveBaseUrl(baseUrl),
        },
      })
      return resp.ok
    } catch {
      return false
    }
  },
}