import { cn } from "@/lib/utils"
import type { LucideIcon } from "lucide-react"
import type { ReactNode } from "react"

interface EmptyStateProps {
  icon: LucideIcon
  title: string
  description?: string
  action?: ReactNode
  variant?: "default" | "hero" | "subtle"
  className?: string
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  variant = "default",
  className,
}: EmptyStateProps) {
  if (variant === "hero") {
    return (
      <div className={cn("flex flex-col items-center justify-center text-center max-w-2xl mx-auto py-20", className)}>
        <div className="relative mb-8">
          <div className="absolute inset-0 bg-gradient-to-br from-accent/20 to-primary/10 blur-2xl rounded-full" />
          <div className="relative size-20 rounded-2xl bg-gradient-to-br from-card to-secondary border border-border/60 flex items-center justify-center shadow-lg">
            <Icon className="size-9 text-primary" strokeWidth={1.5} />
          </div>
        </div>
        <h2 className="font-display text-4xl text-foreground mb-3 tracking-tight">
          {title}
        </h2>
        {description && (
          <p className="text-muted-foreground text-base max-w-md leading-relaxed mb-8">
            {description}
          </p>
        )}
        {action}
      </div>
    )
  }

  if (variant === "subtle") {
    return (
      <div className={cn("flex flex-col items-center justify-center text-center py-8 text-muted-foreground", className)}>
        <Icon className="size-6 mb-2 opacity-50" />
        <p className="text-sm">{title}</p>
        {description && <p className="text-xs mt-1 opacity-70">{description}</p>}
      </div>
    )
  }

  return (
    <div className={cn("flex flex-col items-center justify-center text-center py-16", className)}>
      <div className="size-14 rounded-2xl bg-muted/60 flex items-center justify-center mb-4">
        <Icon className="size-7 text-muted-foreground/60" strokeWidth={1.5} />
      </div>
      <h3 className="text-base font-semibold text-foreground mb-1">{title}</h3>
      {description && (
        <p className="text-sm text-muted-foreground max-w-sm mb-5">{description}</p>
      )}
      {action}
    </div>
  )
}
