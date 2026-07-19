import { useMemo } from "react"
import { diffWords } from "diff"
import { ScrollArea } from "@/components/ui/scroll-area"
import { cn } from "@/lib/utils"

interface DiffViewProps {
  oldText: string
  newText: string
  mode?: "inline" | "side-by-side"
  className?: string
}

export function DiffView({ oldText, newText, mode = "inline", className }: DiffViewProps) {
  const changes = useMemo(() => diffWords(oldText, newText), [oldText, newText])

  if (mode === "side-by-side") {
    return (
      <div className={cn("grid grid-cols-2 gap-2", className)}>
        <div className="rounded-md bg-destructive/5 p-3 text-sm leading-relaxed">
          <div className="text-[10px] font-semibold text-destructive/70 uppercase tracking-wider mb-2">原文</div>
          {changes.map((part, i) => (
            <span
              key={i}
              className={cn(
                part.removed && "bg-destructive/15 text-destructive line-through",
                !part.added && !part.removed && "text-foreground/60",
              )}
            >
              {part.value}
            </span>
          ))}
        </div>
        <div className="rounded-md bg-success/5 p-3 text-sm leading-relaxed">
          <div className="text-[10px] font-semibold text-success/70 uppercase tracking-wider mb-2">修改后</div>
          {changes.map((part, i) => (
            <span
              key={i}
              className={cn(
                part.added && "bg-success/15 text-success",
                !part.added && !part.removed && "text-foreground/60",
              )}
            >
              {part.value}
            </span>
          ))}
        </div>
      </div>
    )
  }

  return (
    <ScrollArea className={cn("max-h-[200px] rounded-md bg-muted/30 p-3 text-sm leading-relaxed", className)}>
      {changes.map((part, i) => (
        <span
          key={i}
          className={cn(
            part.added && "bg-success/20 text-success font-medium",
            part.removed && "bg-destructive/15 text-destructive line-through",
          )}
        >
          {part.value}
        </span>
      ))}
    </ScrollArea>
  )
}
