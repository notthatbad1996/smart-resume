import { describe, it, expect, beforeEach } from "vitest"
import { useAIRewriteTrigger } from "./ai-rewrite-trigger-store"

describe("ai-rewrite-trigger-store", () => {
  beforeEach(() => {
    useAIRewriteTrigger.setState({ target: null })
  })

  it("trigger 设置 target, clear 清空", () => {
    const store = useAIRewriteTrigger.getState()
    expect(store.target).toBeNull()

    store.trigger({ sectionIndex: 2, itemIndex: 0, bulletIndex: null })
    expect(useAIRewriteTrigger.getState().target).toEqual({
      sectionIndex: 2,
      itemIndex: 0,
      bulletIndex: null,
    })

    store.clear()
    expect(useAIRewriteTrigger.getState().target).toBeNull()
  })

  it("不同 target 能被订阅者区分 (精确匹配)", () => {
    const states: Array<ReturnType<typeof useAIRewriteTrigger.getState>["target"]> = []
    const unsub = useAIRewriteTrigger.subscribe((state) => {
      states.push(state.target)
    })

    useAIRewriteTrigger.getState().trigger({
      sectionIndex: 0,
      itemIndex: 1,
      bulletIndex: 0,
    })
    useAIRewriteTrigger.getState().trigger({
      sectionIndex: 1,
      itemIndex: 0,
      bulletIndex: null,
    })
    expect(states).toEqual([
      { sectionIndex: 0, itemIndex: 1, bulletIndex: 0 },
      { sectionIndex: 1, itemIndex: 0, bulletIndex: null },
    ])
    unsub()
  })
})
