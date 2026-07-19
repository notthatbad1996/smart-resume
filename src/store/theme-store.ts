import { create } from "zustand"

const THEME_KEY = "theme"

function readInitial(): boolean {
  try {
    const saved = localStorage.getItem(THEME_KEY)
    if (saved === "dark" || saved === "light") return saved === "dark"
    // 无显式偏好时跟随系统
    return (
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-color-scheme: dark)").matches === true
    )
  } catch {
    return false
  }
}

function apply(dark: boolean) {
  try {
    document.documentElement.classList.toggle("dark", dark)
    localStorage.setItem(THEME_KEY, dark ? "dark" : "light")
    document.documentElement.style.colorScheme = dark ? "dark" : "light"
  } catch {}
}

interface ThemeState {
  dark: boolean
  /** 初始化时同步 DOM 与本地存储 (在 HydrateGate 之后调用一次) */
  init: () => void
  toggle: () => void
  set: (dark: boolean) => void
}

export const useThemeStore = create<ThemeState>((set, get) => ({
  dark: readInitial(),
  init: () => {
    apply(get().dark)
  },
  toggle: () => {
    const next = !get().dark
    apply(next)
    set({ dark: next })
  },
  set: (dark) => {
    apply(dark)
    set({ dark })
  },
}))