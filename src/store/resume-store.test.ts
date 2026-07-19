import { describe, it, expect, beforeAll } from "vitest"
import { useResumeStore } from "./resume-store"

describe("resumeStore", () => {
  beforeAll(async () => {
    useResumeStore.setState({ resumes: [], currentId: null })
  })

  it("has empty initial state", () => {
    const s = useResumeStore.getState()
    expect(s.resumes).toHaveLength(0)
    expect(s.currentId).toBeNull()
  })

  it("setCurrent updates currentId", () => {
    useResumeStore.getState().setCurrent("abc")
    expect(useResumeStore.getState().currentId).toBe("abc")
  })
})