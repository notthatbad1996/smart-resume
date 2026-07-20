"use client"

import { useState } from "react"
import { format, parse } from "date-fns"
import { zhCN } from "date-fns/locale"
import { CalendarIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"

interface MonthPickerProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  allowPresent?: boolean
}

export function MonthPicker({
  value,
  onChange,
  placeholder,
  allowPresent,
}: MonthPickerProps) {
  const [open, setOpen] = useState(false)

  const date =
    value && /^\d{4}-\d{2}$/.test(value)
      ? parse(value, "yyyy-MM", new Date())
      : undefined

  const isPresent = value === "至今"

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            variant="outline"
            size="sm"
            className={cn(
              "w-full justify-start gap-2 font-normal",
              !value && "text-muted-foreground",
            )}
          >
            <CalendarIcon className="size-3.5 shrink-0 text-muted-foreground/60" />
            <span className="truncate">
              {isPresent
                ? "至今"
                : date
                  ? format(date, "yyyy年MM月", { locale: zhCN })
                  : (placeholder || "选择月份")}
            </span>
          </Button>
        }
      />
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={date}
          onSelect={(d) => {
            if (d) {
              onChange(format(d, "yyyy-MM"))
              setOpen(false)
            }
          }}
          captionLayout="dropdown"
          startMonth={new Date(1980, 0)}
          endMonth={new Date(new Date().getFullYear() + 5, 11)}
          autoFocus
        />
        {allowPresent && (
          <div className="border-t border-border/60 p-2">
            <Button
              variant={isPresent ? "default" : "ghost"}
              size="sm"
              className="w-full"
              onClick={() => {
                onChange(isPresent ? "" : "至今")
                setOpen(false)
              }}
            >
              {isPresent ? "取消至今" : "至今"}
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  )
}
