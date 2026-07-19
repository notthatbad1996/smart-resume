import { describe, it, expect } from "vitest"
import { render } from "@testing-library/react"
import { DiffView } from "./diff-view"

describe("DiffView", () => {
  it("renders unchanged text in inline mode", () => {
    const { container } = render(<DiffView oldText="hello world" newText="hello world" />)
    expect(container.textContent).toContain("hello world")
  })

  it("highlights added words", () => {
    const { container } = render(<DiffView oldText="hello" newText="hello world" />)
    const added = container.querySelector('[class*="bg-success"]')
    expect(added?.textContent).toContain("world")
  })

  it("highlights removed words", () => {
    const { container } = render(<DiffView oldText="hello world" newText="hello" />)
    const removed = container.querySelector('[class*="bg-destructive"]')
    expect(removed?.textContent).toContain("world")
  })

  it("renders side-by-side mode with two columns", () => {
    const { container } = render(
      <DiffView oldText="old text" newText="new text" mode="side-by-side" />
    )
    const columns = container.querySelectorAll(".grid-cols-2 > div")
    expect(columns).toHaveLength(2)
  })

  it("renders empty strings", () => {
    const { container } = render(<DiffView oldText="" newText="new content" />)
    expect(container.textContent).toContain("new content")
  })

  it("renders identical long text efficiently", () => {
    const longText = "Lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua."
    const { container } = render(<DiffView oldText={longText} newText={longText} />)
    expect(container.textContent).toContain("Lorem ipsum")
  })
})
