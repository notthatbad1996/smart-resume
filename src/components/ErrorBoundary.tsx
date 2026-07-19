import { Component, type ReactNode, type ErrorInfo } from "react"
import { Button } from "@/components/ui/button"
import { AlertTriangle } from "lucide-react"

interface Props {
  children: ReactNode
}
interface State {
  hasError: boolean
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("App error:", error, info)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center min-h-screen gap-5 px-4">
          <div className="size-14 rounded-2xl bg-destructive/10 flex items-center justify-center">
            <AlertTriangle className="size-7 text-destructive" />
          </div>
          <div className="text-center max-w-md">
            <h1 className="font-display text-2xl mb-2">出错了</h1>
            <p className="text-sm text-muted-foreground leading-relaxed">
              应用遇到了意外错误, 请刷新页面重试。 你的简历数据已保存在本地, 不会丢失。
            </p>
          </div>
          <Button
            variant="default"
            onClick={() => {
              this.setState({ hasError: false })
              window.location.reload()
            }}
          >
            刷新页面
          </Button>
        </div>
      )
    }
    return this.props.children
  }
}
