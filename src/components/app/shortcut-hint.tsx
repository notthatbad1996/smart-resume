import type { ShortcutDef } from "@/lib/shortcuts"

export function ShortcutHint({
  shortcut,
  className,
}: {
  shortcut: ShortcutDef
  className?: string
}) {
  return (
    <span className={`inline-flex items-center gap-0.5 ${className ?? ""}`}>
      {shortcut.keys.map((key, i) => (
        <kbd
          key={i}
          className="font-mono bg-background border border-border/80 px-1 rounded text-[9px] leading-none py-0.5"
        >
          {key}
        </kbd>
      ))}
      <span className="ml-0.5">{shortcut.label}</span>
    </span>
  )
}
