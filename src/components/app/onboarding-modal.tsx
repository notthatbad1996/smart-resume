import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import {
  Sparkles,
  FileText,
  Wand2,
  Eye,
  ArrowRight,
  Check,
  Plus,
  Upload,
  Download,
  Key,
} from "lucide-react"
import { cn } from "@/lib/utils"

const ONBOARDED_KEY = "smart-resume.onboarded.v3"

interface OnboardingModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onGenerateClick: () => void
  onNewClick: () => void
}

interface Step {
  title: string
  description: string
  icon: typeof Sparkles
  content: React.ReactNode
}

export function OnboardingModal({
  open,
  onOpenChange,
  onGenerateClick,
  onNewClick,
}: OnboardingModalProps) {
  const [step, setStep] = useState(0)
  const navigate = useNavigate()

  useEffect(() => {
    if (open) setStep(0)
  }, [open])

  const steps: Step[] = [
    {
      title: "欢迎来到 Smart Resume",
      description: "3 分钟带你了解核心能力",
      icon: Sparkles,
      content: <StepWelcome />,
    },
    {
      title: "三种方式开始",
      description: "选一种最适合你的",
      icon: FileText,
      content: (
        <div className="space-y-3">
          <ActionCard
            icon={Wand2}
            title="一键生成示例"
            description="告诉我们方向和年限, 立即获得完整样例, 然后改成你的"
            recommended
            onClick={() => {
              markOnboarded()
              onGenerateClick()
              onOpenChange(false)
            }}
          />
          <ActionCard
            icon={Plus}
            title="从空白开始"
            description="自己一步步填写, 适合对简历内容了然于胸"
            onClick={() => {
              markOnboarded()
              onNewClick()
              onOpenChange(false)
            }}
          />
          <ActionCard
            icon={Upload}
            title="导入现有简历"
            description="从 JSON 文件恢复, 用于迁移和备份"
            onClick={() => {
              markOnboarded()
              navigate("/")
              setTimeout(() => {
                document.querySelector<HTMLButtonElement>("[data-action='import']")?.click()
              }, 200)
              onOpenChange(false)
            }}
          />
        </div>
      ),
    },
    {
      title: "隐私优先",
      description: "你的数据只属于你",
      icon: Key,
      content: <PrivacyStep />,
    },
  ]

  const currentStep = steps[step]
  const Icon = currentStep.icon
  const isLast = step === steps.length - 1

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-w-lg p-0 overflow-hidden gap-0"
        showCloseButton={false}
      >
        <DialogTitle className="sr-only">欢迎使用 Smart Resume</DialogTitle>
        {/* 顶部进度 */}
        <div className="px-6 pt-5 pb-3 flex items-center gap-1.5">
          {steps.map((_, i) => (
            <div
              key={i}
              className={cn(
                "h-1 flex-1 rounded-full transition-colors",
                i <= step ? "bg-accent" : "bg-accent/15",
              )}
            />
          ))}
        </div>

        {/* 内容 */}
        <div className="px-6 pb-6">
          <div className="flex items-start gap-3 mb-4">
            <div className="size-10 rounded-xl bg-gradient-to-br from-accent/15 to-accent/5 border border-accent/20 flex items-center justify-center shrink-0">
              <Icon className="size-5 text-accent" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-foreground tracking-tight">
                {currentStep.title}
              </h2>
              <p className="text-sm text-muted-foreground mt-0.5">
                {currentStep.description}
              </p>
            </div>
          </div>

          <div className="min-h-[220px]">{currentStep.content}</div>
        </div>

        {/* 底部 */}
        <div className="px-6 py-3 border-t border-border/60 bg-secondary/30 flex items-center justify-between">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              markOnboarded()
              onOpenChange(false)
            }}
            className="text-xs text-muted-foreground hover:text-foreground"
          >
            跳过引导
          </Button>
          <div className="flex gap-2">
            {step > 0 && (
              <Button variant="ghost" size="sm" onClick={() => setStep((s) => s - 1)}>
                上一步
              </Button>
            )}
            {!isLast ? (
              <Button variant="gold" size="sm" onClick={() => setStep((s) => s + 1)}>
                下一步
                <ArrowRight className="size-3.5" />
              </Button>
            ) : (
              <Button
                variant="gold"
                size="sm"
                onClick={() => {
                  markOnboarded()
                  onOpenChange(false)
                }}
              >
                <Check className="size-3.5" />
                开始使用
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function markOnboarded() {
  try {
    localStorage.setItem(ONBOARDED_KEY, "true")
  } catch {}
}

export function shouldShowOnboarding(): boolean {
  try {
    return localStorage.getItem(ONBOARDED_KEY) !== "true"
  } catch {
    return false
  }
}

export function resetOnboarding() {
  try {
    localStorage.removeItem(ONBOARDED_KEY)
  } catch {}
}

function StepWelcome() {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2.5">
        <Feature icon={Wand2} title="AI 智能优化" desc="STAR 改写、JD 匹配" />
        <Feature icon={Eye} title="多套模板" desc="经典/现代/极简" />
        <Feature icon={FileText} title="多版本管理" desc="一岗一版" />
        <Feature icon={Key} title="本地优先" desc="数据 0 外泄" />
      </div>
      <div className="rounded-lg bg-accent/5 border border-accent/20 p-3 flex items-start gap-2.5">
        <Sparkles className="size-3.5 text-accent shrink-0 mt-0.5" />
        <div className="text-xs text-foreground/80 leading-relaxed">
          <strong className="text-foreground">核心价值:</strong>{" "}
          配合 AI 优化, 把 1 份通用简历变成 N 份针对不同岗位的"定制版", 投递命中率提升 3 倍。
        </div>
      </div>
    </div>
  )
}

function Feature({
  icon: Icon,
  title,
  desc,
}: {
  icon: typeof Sparkles
  title: string
  desc: string
}) {
  return (
    <div className="rounded-lg border border-border/60 bg-card p-3">
      <Icon className="size-3.5 text-accent mb-1.5" />
      <div className="text-xs font-semibold">{title}</div>
      <div className="text-[10px] text-muted-foreground mt-0.5">{desc}</div>
    </div>
  )
}

function ActionCard({
  icon: Icon,
  title,
  description,
  recommended,
  onClick,
}: {
  icon: typeof Sparkles
  title: string
  description: string
  recommended?: boolean
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "w-full flex items-start gap-3 p-3 rounded-lg border text-left transition-all",
        recommended
          ? "border-accent/40 bg-accent/5 hover:bg-accent/10"
          : "border-border hover:border-foreground/30 hover:bg-secondary/50",
      )}
    >
      <div
        className={cn(
          "size-9 rounded-lg flex items-center justify-center shrink-0",
          recommended ? "bg-accent/15 text-accent" : "bg-secondary text-muted-foreground",
        )}
      >
        <Icon className="size-4" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold">{title}</span>
          {recommended && (
            <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-accent/20 text-accent">
              推荐
            </span>
          )}
        </div>
        <div className="text-[11px] text-muted-foreground mt-0.5 leading-relaxed">
          {description}
        </div>
      </div>
      <ArrowRight className="size-3.5 text-muted-foreground/50 mt-2.5" />
    </button>
  )
}

function PrivacyStep() {
  return (
    <div className="space-y-4">
      <div className="rounded-lg bg-accent/5 border border-accent/20 p-4 space-y-3">
        <div className="flex items-start gap-3">
          <div className="size-8 rounded-lg bg-sage/15 flex items-center justify-center shrink-0">
            <Key className="size-4 text-sage" />
          </div>
          <div>
            <div className="text-sm font-semibold mb-0.5">所有数据保存在你浏览器中</div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              你的简历、设置、AI 改写记录全部存储在浏览器本地 (IndexedDB)，我们看不到你的简历，也不会上传到任何服务器。
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-border/60 p-4 space-y-3">
        <div className="flex items-start gap-3">
          <div className="size-8 rounded-lg bg-accent/10 flex items-center justify-center shrink-0">
            <Sparkles className="size-4 text-accent" />
          </div>
          <div>
            <div className="text-sm font-semibold mb-0.5">AI 也在本地运行</div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              API Key 只存在你的浏览器中。AI 写请求通过本地代理转发，你的简历内容不会被用于训练模型。
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-border/60 p-4 space-y-3">
        <div className="flex items-start gap-3">
          <div className="size-8 rounded-lg bg-secondary flex items-center justify-center shrink-0">
            <Download className="size-4 text-muted-foreground" />
          </div>
          <div>
            <div className="text-sm font-semibold mb-0.5">你随时可以导出或删除</div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              所有数据可一键导出为纯 JSON 文件，不包含任何元数据。删除简历后数据即从你的浏览器中移除。
            </p>
          </div>
        </div>
      </div>

      <p className="text-[10px] text-muted-foreground/60 text-center pt-1">
        右上角始终显示 <span className="text-sage/80 font-medium">本地储存</span> 标志，提醒你的数据状态
      </p>
    </div>
  )
}
