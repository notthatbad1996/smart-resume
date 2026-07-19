import { describe, it, expect, vi } from "vitest"
import { registry } from "./provider"
import "./index"

describe("AI Provider Registry", () => {
  it("registers and retrieves providers", () => {
    const p = registry.get("openai")
    expect(p).toBeDefined()
    expect(p.id).toBe("openai")
  })

  it("lists all providers", () => {
    expect(registry.list().length).toBeGreaterThan(0)
  })

  it("throws for unknown provider", () => {
    expect(() => registry.get("nonexistent")).toThrow()
  })
})

describe("OpenAI Provider", () => {
  it("validateKey returns false for bad keys", async () => {
    const provider = registry.get("openai")
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("Unauthorized"))
    const result = await provider.validateKey("bad-key")
    expect(result).toBe(false)
    vi.restoreAllMocks()
  })
})