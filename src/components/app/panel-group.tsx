import { useCallback, useEffect, useRef, useState } from "react"
import { cn } from "@/lib/utils"

interface PanelDef {
  id: string
  content: React.ReactNode
  defaultWidth: number
  minWidth: number
  maxWidth: number
}

interface PanelGroupProps {
  panels: PanelDef[]
  storageKey: string
}

function normalize(vals: number[]): number[] {
  const sum = vals.reduce((a, b) => a + b, 0)
  if (sum === 0) return vals
  return vals.map((v) => v / sum)
}

function loadFractions(storageKey: string, panels: PanelDef[]): number[] {
  try {
    const saved = localStorage.getItem(storageKey)
    if (saved) {
      const parsed = JSON.parse(saved) as number[]
      if (parsed.length === panels.length) return normalize(parsed)
    }
  } catch {}
  return normalize(panels.map((p) => p.defaultWidth))
}

export function PanelGroup({ panels, storageKey }: PanelGroupProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [fractions, setFractions] = useState<number[]>(() =>
    loadFractions(storageKey, panels),
  )

  const drag = useRef<{
    index: number
    startX: number
    startFractions: number[]
  } | null>(null)

  const saveFractions = useCallback(
    (vals: number[]) => {
      setFractions(vals)
      localStorage.setItem(storageKey, JSON.stringify(vals))
    },
    [storageKey],
  )

  const handlePointerDown = useCallback(
    (index: number, e: React.PointerEvent) => {
      e.preventDefault()
      drag.current = {
        index,
        startX: e.clientX,
        startFractions: [...fractions],
      }
    },
    [fractions],
  )

  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    const onMove = (e: PointerEvent) => {
      if (!drag.current) return
      const rect = el.getBoundingClientRect()
      const totalW = rect.width
      if (totalW <= 0) return

      const dx = e.clientX - drag.current.startX
      const dp = dx / totalW

      const i = drag.current.index
      const prev = [...drag.current.startFractions]

      if (i + 1 >= prev.length) return

      let newLeft = prev[i] + dp
      let newRight = prev[i + 1] - dp

      newLeft = Math.max(panels[i].minWidth, Math.min(panels[i].maxWidth, newLeft))
      newRight = Math.max(panels[i + 1].minWidth, Math.min(panels[i + 1].maxWidth, newRight))

      const result = prev.map((v, idx) => {
        if (idx === i) return newLeft
        if (idx === i + 1) return newRight
        return v
      })

      saveFractions(normalize(result))
    }

    const onUp = () => {
      drag.current = null
    }

    window.addEventListener("pointermove", onMove)
    window.addEventListener("pointerup", onUp)
    return () => {
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("pointerup", onUp)
    }
  }, [panels, saveFractions])

  return (
    <div ref={containerRef} className="flex-1 min-h-0 flex flex-row items-stretch">
      {panels.flatMap((panel, i) => {
        const items = [
          <div
            key={panel.id}
            className="h-full overflow-hidden min-w-0"
            style={{ flex: `${fractions[i]} 1 0%` }}
          >
            {panel.content}
          </div>,
        ]
        if (i < panels.length - 1) {
          items.push(
            <div
              key={`handle-${i}`}
              onPointerDown={(e) => handlePointerDown(i, e)}
              className={cn(
                "shrink-0 cursor-col-resize touch-none select-none",
                "relative flex items-center justify-center",
                "w-2 bg-transparent",
                "before:absolute before:inset-y-0 before:left-1/2 before:-translate-x-1/2 before:w-[3px] before:rounded-full before:bg-border before:transition-colors",
                "hover:before:bg-border/80 active:before:bg-border",
              )}
            >
              <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-4" />
            </div>,
          )
        }
        return items
      })}
    </div>
  )
}
