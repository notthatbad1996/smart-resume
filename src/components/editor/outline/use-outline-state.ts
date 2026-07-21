import { useMemo, useState, useRef, useEffect } from "react"
import { useResumeStore } from "@/store/resume-store"
import { scrollTo, createBlankItem } from "./utils"
import type { ResumeSection, Resume } from "@/types/resume"

export function useOutlineState() {
  const resume = useResumeStore((s) => s.resumes.find((r) => r.id === s.currentId) ?? null)
  const editResume = useResumeStore((s) => s.editResume)

  const sections = resume?.sections ?? []
  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  const [expandedItems, setExpandedItems] = useState<Set<number>>(new Set(sections.map((_, i) => i)))

  const lockRef = useRef(false)
  const lockTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const sectionIndices = useMemo(() => sections.map((_, i) => i), [sections])

  const sectionElements = useMemo(() => document.querySelectorAll("[data-section-index]"), [sections])

  useEffect(() => {
    if (sectionElements.length === 0) return
    const entriesMap = new Map<Element, number>()
    sectionElements.forEach((el, i) => entriesMap.set(el, i))
    const observer = new IntersectionObserver(
      (entries) => {
        if (lockRef.current) return
        let maxRatio = 0
        let maxIdx = activeIndex ?? 0
        for (const entry of entries) {
          const idx = entriesMap.get(entry.target)
          if (idx === undefined) continue
          if (entry.intersectionRatio > maxRatio) {
            maxRatio = entry.intersectionRatio
            maxIdx = idx
          }
        }
        if (maxRatio > 0) setActiveIndex(maxIdx)
      },
      { rootMargin: "-80px 0px -40% 0px", threshold: [0, 0.1, 0.25, 0.5, 0.75, 1] },
    )
    sectionElements.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [sectionElements])

  const toggleItems = (sectionIndex: number) => {
    setExpandedItems((prev) => {
      const next = new Set(prev)
      if (next.has(sectionIndex)) next.delete(sectionIndex)
      else next.add(sectionIndex)
      return next
    })
  }

  const jumpTo = (sectionIndex: number) => {
    setActiveIndex(sectionIndex)
    lockRef.current = true
    if (lockTimerRef.current) clearTimeout(lockTimerRef.current)
    lockTimerRef.current = setTimeout(() => { lockRef.current = false }, 1500)
    scrollTo(document.querySelector(`[data-section-index="${sectionIndex}"]`))
  }

  const jumpToItem = (sectionIndex: number, itemIndex: number) => {
    setActiveIndex(sectionIndex)
    lockRef.current = true
    if (lockTimerRef.current) clearTimeout(lockTimerRef.current)
    lockTimerRef.current = setTimeout(() => { lockRef.current = false }, 1500)
    scrollTo(document.querySelector(`[data-section-index="${sectionIndex}"] [data-item-index="${itemIndex}"]`))
  }

  const addItem = (section: ResumeSection, index: number) => {
    if (!resume || !("items" in section)) return
    const blank = createBlankItem(section.kind)
    const items = [...section.items, blank]
    const nextSections = [...resume.sections]
    nextSections[index] = { ...section, items } as ResumeSection
    editResume({ ...resume, sections: nextSections, meta: { ...resume.meta, updatedAt: new Date().toISOString() } })
  }

  const duplicateSection = (index: number) => {
    if (!resume) return
    const section = resume.sections[index]
    const copy = JSON.parse(JSON.stringify(section)) as ResumeSection
    copy.id = crypto.randomUUID()
    if ("items" in copy) {
      copy.items = copy.items.map((item: { id: string }) => ({ ...item, id: crypto.randomUUID() }))
    }
    const nextSections = [...resume.sections]
    nextSections.splice(index + 1, 0, copy)
    editResume({ ...resume, sections: nextSections, meta: { ...resume.meta, updatedAt: new Date().toISOString() } })
  }

  const deleteSection = (index: number) => {
    if (!resume || resume.sections.length <= 1) return
    const nextSections = resume.sections.filter((_, i) => i !== index)
    editResume({ ...resume, sections: nextSections, meta: { ...resume.meta, updatedAt: new Date().toISOString() } })
  }

  const deleteItem = (sectionIndex: number, itemIndex: number) => {
    if (!resume) return
    const section = resume.sections[sectionIndex]
    if (!("items" in section)) return
    const items = section.items.filter((_, i) => i !== itemIndex)
    const nextSections = [...resume.sections]
    nextSections[sectionIndex] = { ...section, items } as ResumeSection
    editResume({ ...resume, sections: nextSections, meta: { ...resume.meta, updatedAt: new Date().toISOString() } })
  }

  return {
    resume,
    sections,
    activeIndex,
    expandedItems,
    sectionIndices,
    setActiveIndex,
    setExpandedItems,
    toggleItems,
    jumpTo,
    jumpToItem,
    addItem,
    duplicateSection,
    deleteSection,
    deleteItem,
  }
}
