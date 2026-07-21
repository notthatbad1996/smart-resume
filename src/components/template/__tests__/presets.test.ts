import { describe, it, expect } from "vitest"
import { PRESETS } from "../presets"

describe("presets", () => {
  it("should have 3 presets", () => {
    expect(Object.keys(PRESETS)).toEqual(["classic", "modern", "minimal"])
  })
  it("modern should be 2col", () => {
    expect(PRESETS.modern.skeleton).toBe("2col")
  })
  it("classic should be 1col", () => {
    expect(PRESETS.classic.skeleton).toBe("1col")
  })
})
