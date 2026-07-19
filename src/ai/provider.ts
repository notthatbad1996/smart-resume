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
  apiKey: string
  baseUrl?: string
}

export interface AIProvider {
  id: string
  name: string
  /** 默认 baseUrl,留空则各 provider 内部给定 */
  defaultBaseUrl?: string
  chatStream(req: ChatRequest): Promise<ReadableStream<string>>
  validateKey(key: string, baseUrl?: string): Promise<boolean>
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