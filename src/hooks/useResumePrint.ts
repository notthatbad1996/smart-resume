import { useRef } from "react"
import { useReactToPrint } from "react-to-print"

export function useResumePrint(name?: string) {
  const printRef = useRef<HTMLDivElement>(null)
  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: name ?? "简历",
    pageStyle:
      "@page { margin: 0; size: A4; } html, body { margin: 0; padding: 0; } * { box-sizing: border-box; print-color-adjust: exact; -webkit-print-color-adjust: exact; }",
  })

  return { printRef, handlePrint }
}
