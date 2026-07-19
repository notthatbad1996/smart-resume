import { useState, useRef, useId, type KeyboardEvent } from "react"
import { X } from "lucide-react"
import { cn } from "@/lib/utils"

interface TagInputProps {
  value: string[]
  onChange: (tags: string[]) => void
  placeholder?: string
  suggestions?: string[]
  maxTags?: number
  className?: string
}

export function TagInput({
  value,
  onChange,
  placeholder = "输入后回车添加",
  suggestions = [],
  maxTags = 20,
  className,
}: TagInputProps) {
  const [input, setInput] = useState("")
  const [focused, setFocused] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  // 用 useId 保证每个 TagInput 实例都有唯一 ID
  const id = useId()

  const addTag = (tag: string) => {
    const trimmed = tag.trim()
    if (!trimmed) return
    if (value.includes(trimmed)) return
    if (value.length >= maxTags) return
    onChange([...value, trimmed])
    setInput("")
  }

  const removeTag = (tag: string) => {
    onChange(value.filter((t) => t !== tag))
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault()
      addTag(input)
    } else if (e.key === "Backspace" && !input && value.length > 0) {
      // 删除最后一个 tag
      removeTag(value[value.length - 1])
    }
  }

  const filteredSuggestions = suggestions
    .filter((s) => !value.includes(s) && s.toLowerCase().includes(input.toLowerCase()))
    .slice(0, 6)

  return (
    <div className={cn("space-y-2", className)}>
      <div
        className={cn(
          "min-h-[42px] w-full rounded-lg border bg-background px-2 py-1.5 flex flex-wrap gap-1.5 items-center transition-shadow",
          focused ? "border-ring ring-[3px] ring-ring/30" : "border-input",
        )}
        onMouseDown={(e) => {
          // 避免点击 container 时 input 失焦,但允许点击 tag 上的按钮
          const target = e.target as HTMLElement
          if (target.closest("button")) return
          e.preventDefault()
          inputRef.current?.focus()
        }}
      >
        {value.map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-accent/10 text-accent-foreground text-accent text-xs font-medium border border-accent/20"
          >
            {tag}
            <button
              type="button"
              onClick={() => removeTag(tag)}
              className="hover:bg-accent/20 rounded-sm -mr-0.5 size-4 flex items-center justify-center"
            >
              <X className="size-2.5" />
            </button>
          </span>
        ))}
        <input
          id={id}
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => setFocused(true)}
          onBlur={() => setTimeout(() => setFocused(false), 150)}
          placeholder={value.length === 0 ? placeholder : ""}
          className="flex-1 min-w-[80px] outline-none bg-transparent text-sm px-1"
        />
      </div>
      {focused && filteredSuggestions.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          <span className="text-[10px] text-muted-foreground py-1">推荐:</span>
          {filteredSuggestions.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => addTag(s)}
              className="text-[11px] px-2 py-0.5 rounded-md border border-border hover:border-accent/40 hover:bg-accent/5 text-muted-foreground hover:text-foreground transition-colors"
            >
              + {s}
            </button>
          ))}
        </div>
      )}
      {value.length > 0 && (
        <p className="text-[10px] text-muted-foreground/70">
          {value.length} 项 · 回车添加, 退格删除
        </p>
      )}
    </div>
  )
}
