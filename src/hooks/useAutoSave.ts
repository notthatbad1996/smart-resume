import { useEffect, useRef } from "react"

export function useAutoSave(save: () => void, intervalMs = 30000) {
  const saveRef = useRef(save)

  // 在 effect 中同步最新回调, 避免渲染期写 ref
  useEffect(() => {
    saveRef.current = save
  }, [save])

  useEffect(() => {
    const id = setInterval(() => saveRef.current(), intervalMs)
    return () => clearInterval(id)
  }, [intervalMs])
}
