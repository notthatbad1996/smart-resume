import { render } from "@testing-library/react"
import { describe, it, expect } from "vitest"
import { OneColumnLayout } from "../OneColumnLayout"
import { CLASSIC_LAYOUT, CLASSIC_THEME, getDefaultPlacement } from "../../presets"
import { createBlankResume } from "@/data/factories"

describe("OneColumnLayout", () => {
  it("renders without crashing", () => {
    const resume = createBlankResume()
    const layout = { ...CLASSIC_LAYOUT, placement: getDefaultPlacement(resume.sections, "1col") }
    const { container } = render(<OneColumnLayout resume={resume} layout={layout} theme={CLASSIC_THEME} />)
    expect(container.querySelector(".max-w-\\[210mm\\]")).toBeTruthy()
  })
})
