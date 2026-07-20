import { useEffect } from "react"
import { toast } from "sonner"
import { useResumeHistoryStore } from "@/store/resume-history-store"
import { openAssistantChat } from "@/store/chat-trigger-store"
import type { Resume } from "@/types/resume"

interface ShortcutProps {
  currentResume: Resume | null
  updateResume: (r: Resume) => Promise<void>
  onPreview: () => void
  onGenerate: () => void
  onPrint: () => void
}

export function useEditorShortcuts({
  currentResume,
  updateResume,
  onPreview,
  onGenerate,
  onPrint,
}: ShortcutProps) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey
      if (!mod) return
      if (e.key === "s") {
        e.preventDefault()
        if (currentResume) {
          updateResume(currentResume).then(() => {
            toast.success("已保存", { duration: 1500 })
          })
        }
      } else if (e.key === "n") {
        e.preventDefault()
        onGenerate()
      } else if (e.key === "p") {
        e.preventDefault()
        onPrint()
      } else if ((e.key === "z" || e.key === "Z") && e.shiftKey) {
        e.preventDefault()
        const history = useResumeHistoryStore.getState()
        const next = history.redo()
        if (next && currentResume) {
          history.pushUndo(currentResume)
          updateResume(next)
          toast.success("已重做", { duration: 1500 })
        }
      } else if (e.key === "z" || e.key === "Z") {
        e.preventDefault()
        const history = useResumeHistoryStore.getState()
        const prev = history.undo()
        if (prev && currentResume) {
          history.pushRedo(currentResume)
          updateResume(prev)
          toast.success("已撤销", { duration: 1500 })
        }
      } else if (e.key === ".") {
        e.preventDefault()
        openAssistantChat()
      } else if (e.key === "/") {
        e.preventDefault()
        onPreview()
      }
    }
    window.addEventListener("keydown", handler)
    return () => window.removeEventListener("keydown", handler)
  }, [currentResume, updateResume, onPreview, onGenerate, onPrint])
}
