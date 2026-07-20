import { useEffect, useCallback } from "react"
import { toast } from "sonner"
import { useAIAuditStore } from "@/store/ai-audit-store"
import type { Resume } from "@/types/resume"

export function useResumeAudit(currentResume: Resume | null) {
  const runAudit = useAIAuditStore((s) => s.runAudit)
  const resetAudit = useAIAuditStore((s) => s.reset)
  const auditIssueCount = useAIAuditStore((s) => s.issues.length)

  // 简历变化时自动重跑 (静默)
  useEffect(() => {
    if (currentResume) {
      runAudit(currentResume, { silent: true })
    }
  }, [currentResume, runAudit])

  // 组件卸载时重置
  useEffect(() => {
    return () => {
      resetAudit()
    }
  }, [resetAudit])

  const handleRunAudit = useCallback(() => {
    if (!currentResume) return
    runAudit(currentResume, { force: true })
    setTimeout(() => {
      const count = useAIAuditStore.getState().issues.length
      const impact = useAIAuditStore.getState().totalImpact()
      if (count === 0) {
        toast.success("体检完成", {
          description: "你的简历没有明显问题, 继续保持 ✨",
          duration: 2500,
        })
      } else {
        toast("体检完成", {
          description: `发现 ${count} 条优化建议, 预计可加 ${impact} 分`,
          duration: 3500,
        })
      }
    }, 100)
  }, [currentResume, runAudit])

  return { auditIssueCount, handleRunAudit }
}
