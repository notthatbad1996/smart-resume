import { Label } from "@/components/ui/label"
import { TextareaWithAI } from "./textarea-with-ai"

interface CustomSectionProps {
  content: string
  onChange: (content: string) => void
}

export function CustomSection({ content, onChange }: CustomSectionProps) {
  return (
    <div>
      <Label className="text-[11px] text-muted-foreground mb-1.5 block">
        自定义内容
      </Label>
      <TextareaWithAI
        value={content}
        onChange={onChange}
        rows={6}
        placeholder="自由输入内容, 比如: 个人作品集介绍、开源贡献、出版物、演讲经历等"
        className="text-sm leading-relaxed"
      />
    </div>
  )
}
