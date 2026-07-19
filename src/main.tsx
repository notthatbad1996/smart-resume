import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "./index.css"
import App from "./App"
import { useThemeStore } from "@/store/theme-store"

// 渲染前同步主题, 避免深色模式首屏闪烁
useThemeStore.getState().init()

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)