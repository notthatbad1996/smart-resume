export function ProgressBar({ completion }: { completion: number }) {
  const color =
    completion < 20 ? "bg-red-400/40" :
    completion < 60 ? "bg-amber-400/40" :
    "bg-emerald-400/40"
  return (
    <div className="absolute bottom-0 left-0 right-0 h-[3px]">
      <div className={`h-full transition-all duration-500 ${color}`} style={{ width: `${Math.min(100, completion)}%` }} />
    </div>
  )
}
