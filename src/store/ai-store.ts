import { create } from "zustand"
import { registry } from "@/ai/"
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
    const baseUrl = settings.baseUrls[settings.provider]

    const MAX_RETRIES = 1          // 最多重试 1 次（共尝试 2 次）
    const RETRY_DELAY_MS = 500
    let lastError: unknown

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
      const abortController = new AbortController()
      set({ streaming: true, error: null, abortController })

      try {
        const messages = [{ role: "user" as const, content: prompt }]
        const req = {
          model: settings.model,
          messages,
          temperature: settings.temperature,
          maxTokens: settings.maxTokens,
          signal: abortController.signal,
          apiKey,
          baseUrl,
        }
        const stream = await provider.chatStream(req)
        const reader = stream.getReader()

        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          yield value
        }
        // 成功完成
        set({ streaming: false, abortController: null })
        return
      } catch (e: unknown) {
        lastError = e
        if (e instanceof DOMException && e.name === "AbortError") {
          // 用户主动取消
          set({ streaming: false, abortController: null })
          return
        }
        if (attempt < MAX_RETRIES) {
          // 非最后一次: 清除错误状态，延迟后重试
          console.warn(`AI streamChat attempt ${attempt + 1} failed, retrying in ${RETRY_DELAY_MS}ms...`, e)
          set({ streaming: false, error: null })
          await new Promise((r) => setTimeout(r, RETRY_DELAY_MS))
          continue
        }
      }
    }

    // 所有尝试均失败
    set({
      streaming: false,
      error: lastError instanceof Error ? lastError.message : "AI 请求失败，请重试",
      abortController: null,
    })
  },

  cancel: () => {
    const { abortController } = get()
    abortController?.abort()
    set({ streaming: false, abortController: null })
  },
}))