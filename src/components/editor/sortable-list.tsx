import { useRef } from "react"
import { useDrag, useDrop } from "react-dnd"
import { Button } from "@/components/ui/button"
import { GripVertical, ChevronUp, ChevronDown, Trash2 } from "lucide-react"

/** 为每个列表生成唯一 DnD 类型 */
export function dndType(base: string, id: string) {
  return `${base}::${id}`
}

/** 拖拽排序 Hook */
export function useSortableItem({ index, type, onMove }: {
  index: number
  type: string
  onMove: (from: number, to: number) => void
}) {
  const ref = useRef<HTMLDivElement>(null)

  const [{ isDragging }, drag] = useDrag({
    type,
    item: { index, type },
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
  })

  const [, drop] = useDrop({
    accept: type,
    hover: (dragged: { index: number; type: string }, monitor) => {
      if (!ref.current) return
      if (dragged.index === index) return
      const rect = ref.current.getBoundingClientRect()
      const midY = (rect.bottom - rect.top) / 2
      const client = monitor.getClientOffset()
      if (!client) return
      const hoverY = client.y - rect.top
      if (dragged.index < index && hoverY < midY) return
      if (dragged.index > index && hoverY > midY) return
      onMove(dragged.index, index)
      dragged.index = index
    },
  })

  drag(drop(ref))
  return { ref, isDragging }
}

/** 条目操作工具栏 (拖拽手柄 + 移动按钮 + 删除) */
export function ItemToolbar({
  drag,
  dragRef,
  onMoveUp,
  onMoveDown,
  onDelete,
  isFirst,
  isLast,
  className,
}: {
  drag?: boolean
  dragRef?: (el: HTMLElement | null) => void
  onMoveUp?: () => void
  onMoveDown?: () => void
  onDelete?: () => void
  isFirst?: boolean
  isLast?: boolean
  className?: string
}) {
  return (
    <div className={"flex items-center gap-0.5 shrink-0" + (className ? " " + className : "")}>
      {drag && (
        <span
          ref={dragRef as React.Ref<HTMLSpanElement>}
          className="inline-flex items-center justify-center size-6 rounded hover:bg-secondary/80 cursor-grab active:cursor-grabbing text-muted-foreground/40 hover:text-muted-foreground transition-colors"
          title="拖拽排序"
        >
          <GripVertical className="size-3.5" />
        </span>
      )}
      {onMoveUp && !isFirst && (
        <Button variant="ghost" size="icon-xs" onClick={onMoveUp} title="上移">
          <ChevronUp className="size-3" />
        </Button>
      )}
      {onMoveDown && !isLast && (
        <Button variant="ghost" size="icon-xs" onClick={onMoveDown} title="下移">
          <ChevronDown className="size-3" />
        </Button>
      )}
      {onDelete && (
        <Button variant="ghost" size="icon-xs" onClick={onDelete} title="删除" className="text-muted-foreground hover:text-destructive">
          <Trash2 className="size-3" />
        </Button>
      )}
    </div>
  )
}
