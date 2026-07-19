import { registry } from "./provider"
import { openai } from "./providers/openai"

registry.register(openai)

export { registry } from "./provider"
export type { AIProvider, ChatRequest, ChatMessage } from "./provider"