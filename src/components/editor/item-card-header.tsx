/**
 * 条目卡片头: #编号 + 主标题(公司/学校/项目) + 副标题(职位/专业/角色)
 * 不再用图标表达板块类型 (板块类型已由 SectionWrapper 头部说明)
 *
 * 注意：删除按钮在 ItemToolbar 中，本组件只显示标题信息。
 */
export function ItemCardHeader({
  index,
  title,
  subtitle,
  placeholder,
}: {
  index: number
  title?: string
  subtitle?: string
  placeholder: string
}) {
  return (
    <div className="min-w-0 flex-1">
      <div className="flex items-baseline gap-2">
        <span className="font-mono text-[10px] text-muted-foreground/50 tabular-nums">
          #{String(index + 1).padStart(2, "0")}
        </span>
        <span className="text-sm font-semibold text-foreground truncate">
          {title || placeholder}
        </span>
      </div>
      {subtitle && (
        <div className="text-[11px] text-muted-foreground mt-0.5 ml-7 truncate">
          {subtitle}
        </div>
      )}
    </div>
  )
}
