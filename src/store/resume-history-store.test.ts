import { describe, it, expect, beforeEach } from "vitest"
import { useResumeHistoryStore } from "./resume-history-store"
import type { Resume } from "@/types/resume"

const makeResume = (name: string): Resume => ({
  id: "test-id",
  name,
  sections: [],
  meta: { templateId: "classic", createdAt: "", updatedAt: "" },
})

describe("resume-history-store", () => {
  beforeEach(() => {
    useResumeHistoryStore.getState().reset()
  })

  it("pushSnapshot adds to undo stack", () => {
    const r = makeResume("v1")
    useResumeHistoryStore.getState().pushSnapshot(r, "edit")
    expect(useResumeHistoryStore.getState().undoStack).toHaveLength(1)
  })

  it("undo returns most recent snapshot", () => {
    const v1 = makeResume("v1")
    const v2 = makeResume("v2")
    useResumeHistoryStore.getState().pushSnapshot(v1, "edit-v1")
    useResumeHistoryStore.getState().pushSnapshot(v2, "edit-v2")
    const restored = useResumeHistoryStore.getState().undo()
    expect(restored?.name).toBe("v2")
    expect(useResumeHistoryStore.getState().undoStack).toHaveLength(1)
  })

  it("redo restores from redo stack", () => {
    const v1 = makeResume("v1")
    const v2 = makeResume("v2")
    useResumeHistoryStore.getState().pushSnapshot(v1, "edit-v1")
    useResumeHistoryStore.getState().pushSnapshot(v2, "edit-v2")
    useResumeHistoryStore.getState().undo()
    useResumeHistoryStore.getState().pushRedo(makeResume("current"))
    const restored = useResumeHistoryStore.getState().redo()
    expect(restored?.name).toBe("current")
  })

  it("new pushSnapshot clears redo stack", () => {
    useResumeHistoryStore.getState().pushSnapshot(makeResume("v1"), "edit-v1")
    useResumeHistoryStore.getState().pushSnapshot(makeResume("v2"), "edit-v2")
    useResumeHistoryStore.getState().undo()
    useResumeHistoryStore.getState().pushRedo(makeResume("current"))
    expect(useResumeHistoryStore.getState().redoStack).toHaveLength(1)
    useResumeHistoryStore.getState().pushSnapshot(makeResume("v3"), "edit-v3")
    expect(useResumeHistoryStore.getState().redoStack).toHaveLength(0)
  })

  it("limits stack to MAX_STACK (50)", () => {
    for (let i = 0; i < 60; i++) {
      useResumeHistoryStore.getState().pushSnapshot(makeResume(`v${i}`), `edit-${i}`)
    }
    expect(useResumeHistoryStore.getState().undoStack.length).toBe(50)
  })

  it("pushRedo adds to redo stack without affecting undo", () => {
    useResumeHistoryStore.getState().pushSnapshot(makeResume("v1"), "edit")
    useResumeHistoryStore.getState().undo()
    useResumeHistoryStore.getState().pushRedo(makeResume("current"))
    expect(useResumeHistoryStore.getState().redoStack).toHaveLength(1)
    expect(useResumeHistoryStore.getState().undoStack).toHaveLength(0)
  })

  it("pushUndo adds to undo stack without clearing redo", () => {
    useResumeHistoryStore.getState().pushRedo(makeResume("current"))
    useResumeHistoryStore.getState().pushUndo(makeResume("restored"))
    expect(useResumeHistoryStore.getState().undoStack).toHaveLength(1)
    expect(useResumeHistoryStore.getState().redoStack).toHaveLength(1)
  })
})
