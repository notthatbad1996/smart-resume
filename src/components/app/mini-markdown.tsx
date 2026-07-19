import { cn } from "@/lib/utils"

/**
 * 极轻量的 Markdown 渲染器, 专为 AI 分析结果 (report 体) 优化。
 * 不引入外部依赖, 只支持 AI 实际会输出的子集:
 *   ## / ### 标题、**粗体**、`code`、- / 1. 列表、> 引用、空行分段。
 * 不支持的语法直接以纯文本呈现, 不会破坏布局。
 */

interface MiniMarkdownProps {
  text: string
  className?: string
}

interface Block {
  type: "h2" | "h3" | "p" | "ul" | "ol" | "quote"
  items?: string[]
  text?: string
}

function parseBlocks(src: string): Block[] {
  const lines = src.replace(/\r\n/g, "\n").split("\n")
  const blocks: Block[] = []
  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    // 跳过空行
    if (!line.trim()) {
      i++
      continue
    }
    // 引用
    if (/^>\s?/.test(line)) {
      const buf: string[] = []
      while (i < lines.length && /^>\s?/.test(lines[i])) {
        buf.push(lines[i].replace(/^>\s?/, ""))
        i++
      }
      blocks.push({ type: "quote", items: buf })
      continue
    }
    // 标题
    if (/^###\s+/.test(line)) {
      blocks.push({ type: "h3", text: line.replace(/^###\s+/, "").trim() })
      i++
      continue
    }
    if (/^##\s+/.test(line)) {
      blocks.push({ type: "h2", text: line.replace(/^##\s+/, "").trim() })
      i++
      continue
    }
    if (/^#\s+/.test(line)) {
      blocks.push({ type: "h2", text: line.replace(/^#\s+/, "").trim() })
      i++
      continue
    }
    // 无序列表
    if (/^\s*[-•*]\s+/.test(line)) {
      const items: string[] = []
      while (i < lines.length && /^\s*[-•*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-•*]\s+/, "").trim())
        i++
      }
      blocks.push({ type: "ul", items })
      continue
    }
    // 有序列表
    if (/^\s*\d+[.)]\s+/.test(line)) {
      const items: string[] = []
      while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+[.)]\s+/, "").trim())
        i++
      }
      blocks.push({ type: "ol", items })
      continue
    }
    // 普通段落 (连续非空、非特殊前缀行合并)
    const buf: string[] = []
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^#{1,3}\s+/.test(lines[i]) &&
      !/^\s*[-•*]\s+/.test(lines[i]) &&
      !/^\s*\d+[.)]\s+/.test(lines[i]) &&
      !/^>\s?/.test(lines[i])
    ) {
      buf.push(lines[i])
      i++
    }
    blocks.push({ type: "p", text: buf.join(" ").trim() })
  }
  return blocks
}

/** 行内: **粗体** 与 `code` */
function renderInline(text: string, keyBase: string) {
  const parts: React.ReactNode[] = []
  const regex = /(\*\*([^*]+)\*\*|`([^`]+)`)/g
  let lastIndex = 0
  let m: RegExpExecArray | null
  let k = 0
  while ((m = regex.exec(text)) !== null) {
    if (m.index > lastIndex) parts.push(text.slice(lastIndex, m.index))
    if (m[2] !== undefined) {
      parts.push(
        <strong key={`${keyBase}-b-${k}`} className="font-semibold text-foreground">
          {m[2]}
        </strong>,
      )
    } else if (m[3] !== undefined) {
      parts.push(
        <code
          key={`${keyBase}-c-${k}`}
          className="font-mono text-[0.85em] px-1 py-0.5 rounded bg-muted text-foreground/90"
        >
          {m[3]}
        </code>,
      )
    }
    lastIndex = regex.lastIndex
    k++
  }
  if (lastIndex < text.length) parts.push(text.slice(lastIndex))
  return parts
}

export function MiniMarkdown({ text, className }: MiniMarkdownProps) {
  const blocks = parseBlocks(text)
  return (
    <div className={cn("space-y-3 text-sm leading-relaxed text-foreground/90", className)}>
      {blocks.map((b, bi) => {
        switch (b.type) {
          case "h2":
            return (
              <h3 key={bi} className="font-display text-lg text-foreground mt-4 first:mt-0 flex items-center gap-2">
                <span className="h-4 w-1 rounded-full bg-accent" />
                {b.text}
              </h3>
            )
          case "h3":
            return (
              <h4 key={bi} className="text-sm font-semibold text-foreground mt-3 first:mt-0">
                {b.text}
              </h4>
            )
          case "quote":
            return (
              <blockquote
                key={bi}
                className="border-l-2 border-accent/50 pl-3 text-muted-foreground italic"
              >
                {b.items?.map((t, ti) => (
                  <p key={ti}>{renderInline(t, `q-${bi}-${ti}`)}</p>
                ))}
              </blockquote>
            )
          case "ul":
            return (
              <ul key={bi} className="space-y-1.5 pl-1">
                {b.items?.map((t, ti) => (
                  <li key={ti} className="flex gap-2">
                    <span className="mt-[0.55em] size-1.5 rounded-full bg-accent shrink-0" />
                    <span className="flex-1">{renderInline(t, `u-${bi}-${ti}`)}</span>
                  </li>
                ))}
              </ul>
            )
          case "ol":
            return (
              <ol key={bi} className="space-y-1.5">
                {b.items?.map((t, ti) => (
                  <li key={ti} className="flex gap-2.5">
                    <span className="font-mono text-[11px] font-semibold text-accent shrink-0 w-5 text-right mt-0.5">
                      {ti + 1}.
                    </span>
                    <span className="flex-1">{renderInline(t, `o-${bi}-${ti}`)}</span>
                  </li>
                ))}
              </ol>
            )
          default:
            return (
              <p key={bi} className="text-foreground/85">
                {renderInline(b.text ?? "", `p-${bi}`)}
              </p>
            )
        }
      })}
    </div>
  )
}