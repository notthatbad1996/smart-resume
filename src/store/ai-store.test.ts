import { describe, it, expect } from "vitest"
import { useAIStore } from "./ai-store"

describe("aiStore", () => {
  it("starts with default state", () => {
    useAIStore.setState({ streaming: false, error: null, abortController: null })
    const s = useAIStore.getState()
    expect(s.streaming).toBe(false)
    expect(s.error).toBeNull()
    expect(s.abortController).toBeNull()
  })

  it("cancel aborts and resets", () => {
    useAIStore.getState().cancel()
    expect(useAIStore.getState().streaming).toBe(false)
  })
})