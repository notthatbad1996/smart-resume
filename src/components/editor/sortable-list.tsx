import { useRef, type ReactNode, type RefObject } from "react"
import { useDrag, useDrop } from "react-dnd"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { GripVertical, ChevronUp, ChevronDown, Trash2 } from "lucide-react"

// ─── 用于标记 DnD 类型的工厂 ──────────────────────────────

/** 为每个列表生成唯一 DnD 类型，避免不同列表之间互相干扰 */
export function dndType(base: string, id: string) {
  return `${base}::${id}`
}

// ─── Hook: 单条排序逻辑 ──────────────────────────────────

interface UseSortableItemOptions {
  index: number
  type: string
  onMove: (from: number, to: number) => void
}

export function useSortableItem({ index, type, onMove }: UseSortableItemOptions) {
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

      // 向下拖：只有过了中线才触发
      if (dragged.index < index && hoverY < midY) return
      // 向上拖：只有过了中线才触发
      if (dragged.index > index && hoverY > midY) return

      onMove(dragged.index, index)
      dragged.index = index
    },
  })

  drag(drop(ref))

  return { ref, isDragging }
}

// ─── SortableList 组件 ──────────────────────────────────

export interface SortableListRenderProps<T> {
  item: T
  index: number
  /** 当前 item 是否为列表第一个 */
  isFirst: boolean
  /** 当前 item 是否为列表最后一个 */
  isLast: boolean
  /** 是否正在被拖拽 */
  isDragging: boolean
  /** DnD 容器 ref，必须绑定到 item 的最外层容器 */
  dragRef: RefObject<HTMLDivElement | null>
  /** 上移 */
  moveUp: () => void
  /** 下移 */
  moveDown: () => void
  /** 删除 */
  remove: () => void
}

interface SortableListProps<T> {
  items: T[]
  onChange: (items: T[]) => void
  renderItem: (props: SortableListRenderProps<T>) => ReactNode
  /** 用于生成 React key */
  keyFn: (item: T, index: number) => string
  /** DnD type，不同列表必须不同 */
  dndType: string
  className?: string
  /** 底部追加按钮 */
  addButton?: ReactNode
}

export function SortableList<T>({
  items,
  onChange,
  renderItem,
  keyFn,
  dndType,
  className,
  addButton,
}: SortableListProps<T>) {
  const move = (from: number, to: number) => {
    if (from === to) return
    const next = [...items]
    const [moved] = next.splice(from, 1)
    next.splice(to, 0, moved)
    onChange(next)
  }

  return (
    <div className={cn("space-y-3", className)}>
      {items.map((item, index) => (
        <SortableListItem
          key={keyFn(item, index)}
          index={index}
          type={dndType}
          onMove={move}
          isFirst={index === 0}
          isLast={index === items.length - 1}
          onDelete={() => onChange(items.filter((_, i) => i !== index))}
        >
          {(dragProps) =>
            renderItem({
              item,
              index,
              isFirst: index === 0,
              isLast: index === items.length - 1,
              isDragging: dragProps.isDragging,
              dragRef: dragProps.ref,
              moveUp: () => index > 0 && move(index, index - 1),
              moveDown: () => index < items.length - 1 && move(index, index + 1),
              remove: () => onChange(items.filter((_, i) => i !== index)),
            })
          }
        </SortableListItem>
      ))}
      {addButton}
    </div>
  )
}

// ─── SortableListItem 内部组件 ───────────────────────────

function SortableListItem({
  index,
  type,
  onMove,
  isFirst: _isFirst,
  isLast: _isLast,
  onDelete: _onDelete,
  children,
}: {
  index: number
  type: string
  onMove: (from: number, to: number) => void
  isFirst: boolean
  isLast: boolean
  onDelete: () => void
  children: (props: {
    ref: RefObject<HTMLDivElement | null>
    isDragging: boolean
  }) => ReactNode
}) {
  const { ref, isDragging } = useSortableItem({ index, type, onMove })

  return <>{children({ ref, isDragging })}</>
}

// ─── 拖拽手柄 + 移动按钮 + 删除按钮 组合 ─────────────────

interface ItemToolbarProps {
  /** 是否显示拖拽手柄 */
  drag?: boolean
  /** 拖拽手柄的 ref */
  dragRef?: (el: HTMLElement | null) => void
  /** 上移回调（不传则隐藏按钮） */
  onMoveUp?: () => void
  /** 下移回调（不传则隐藏按钮） */
  onMoveDown?: () => void
  /** 删除回调（不传则隐藏按钮） */
  onDelete?: () => void
  isFirst?: boolean
  isLast?: boolean
  className?: string
}

export function ItemToolbar({
  drag,
  dragRef,
  onMoveUp,
  onMoveDown,
  onDelete,
  isFirst,
  isLast,
  className,
}: ItemToolbarProps) {
  return (
    <div className={cn("flex items-center gap-0.5 shrink-0", className)}>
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
        <Button
          variant="ghost"
          size="icon-xs"
          onClick={onDelete}
          title="删除"
          className="text-muted-foreground hover:text-destructive"
        >
          <Trash2 className="size-3" />
        </Button>
      )}
    </div>
  )
}
