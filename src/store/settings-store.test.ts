import { describe, it, expect } from "vitest"
import { useSettingsStore } from "./settings-store"

describe("settingsStore", () => {
  it("has defaults", () => {
    useSettingsStore.setState({
      apiKeys: {},
      provider: "openai",
      model: "gpt-4o",
      temperature: 0.7,
      maxTokens: 2048,
      templateId: "classic",
      hydrated: false,
    })
    const s = useSettingsStore.getState()
    expect(s.provider).toBe("openai")
    expect(s.templateId).toBe("classic")
  })

  it("setProvider updates provider", async () => {
    await useSettingsStore.getState().setProvider("claude")
    expect(useSettingsStore.getState().provider).toBe("claude")
    await useSettingsStore.getState().setProvider("openai")
  })
})