import { useEffect, useRef } from "react"

export function useAutoSave(save: () => void, intervalMs = 30000) {
  const saveRef = useRef(save)
  saveRef.current = save

  useEffect(() => {
    const id = setInterval(() => saveRef.current(), intervalMs)
    return () => clearInterval(id)
  }, [intervalMs])
}