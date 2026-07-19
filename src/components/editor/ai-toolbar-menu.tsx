import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"
import { Sparkles, Search, FileEdit, MessageSquare, Settings } from "lucide-react"

interface AIToolbarMenuProps {
  onAudit: () => void
  onJDMatch: () => void
  onGenerateVersion: () => void
  onCoach: () => void
  onSettings: () => void
  issueCount: number
}

export function AIToolbarMenu({ onAudit, onJDMatch, onGenerateVersion, onCoach, onSettings, issueCount }: AIToolbarMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="sm" className="h-8 relative">
        <Sparkles className="size-3.5" />
        <span className="hidden md:inline ml-1">AI 工具箱</span>
        {issueCount > 0 && (
          <span className="ml-1 size-4 rounded-full bg-accent text-accent-foreground text-[9px] font-bold flex items-center justify-center">
            {issueCount > 9 ? "9+" : issueCount}
          </span>
        )}
      </Button>} />
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuGroup>
          <DropdownMenuItem onClick={onAudit}>
            <Search className="size-3.5 mr-2" />
            全面体检
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onJDMatch}>
            <FileEdit className="size-3.5 mr-2" />
            JD 匹配分析
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onGenerateVersion}>
            <Sparkles className="size-3.5 mr-2" />
            生成定制版本
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onCoach}>
            <MessageSquare className="size-3.5 mr-2" />
            AI 教练对话
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuGroup>
          <DropdownMenuItem onClick={onSettings}>
            <Settings className="size-3.5 mr-2" />
            AI 设置
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
