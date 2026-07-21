export function ProgressBar({ completion }: { completion: number }) {
  const color =
    completion < 20 ? "bg-red-400/50" :
    completion < 60 ? "bg-amber-400/50" :
    "bg-emerald-400/50"
  return (
    <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-border/5">
      <div className={`h-full transition-all duration-500 ${color}`} style={{ width: `${Math.min(100, completion)}%` }} />
    </div>
  )
}
