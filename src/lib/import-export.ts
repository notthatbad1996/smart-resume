import type { Resume } from "@/types/resume"
import { ResumeSchema } from "@/types/resume"

export function exportResumeToFile(resume: Resume) {
  const data = { exportedAt: new Date().toISOString(), format: "smart-resume-v1", resume }
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = `${resume.name}.json`
  a.click()
  URL.revokeObjectURL(url)
}

export function exportAllToFile(resumes: Resume[]) {
  const blob = new Blob(
    [JSON.stringify({ version: 1, resumes }, null, 2)],
    { type: "application/json" },
  )
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = `smart-resume-backup.json`
  a.click()
  URL.revokeObjectURL(url)
}

export function validateImportedResume(data: unknown): data is Resume {
  return ResumeSchema.safeParse(data).success
}

export function importResumeFromFile(): Promise<Resume | null> {
  return new Promise((resolve) => {
    const input = document.createElement("input")
    input.type = "file"
    input.accept = ".json"
    input.onchange = async () => {
      const file = input.files?.[0]
      if (!file) {
        resolve(null)
        return
      }
      try {
        const text = await file.text()
        const data = JSON.parse(text)
        if (validateImportedResume(data)) {
          resolve(data)
        } else {
          resolve(null)
        }
      } catch {
        resolve(null)
      }
    }
    input.click()
  })
}