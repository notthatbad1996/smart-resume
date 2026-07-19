import { create } from "zustand"
import { createComputed } from "zustand-computed"
import type { Resume } from "@/types/resume"

interface ResumeSnapshot {
  id: string
  resume: Resume
  label: string
  timestamp: number
  oldText?: string
  newText?: string
  target?: { sectionIndex?: number; itemIndex?: number; bulletIndex?: number }
}

interface ResumeHistoryState {
  undoStack: ResumeSnapshot[]
  redoStack: ResumeSnapshot[]
  /** Push current resume to undo + clear redo (normal editing) */
  pushSnapshot: (resume: Resume, label: string, opts?: { oldText?: string; newText?: string; target?: ResumeSnapshot["target"] }) => void
  /** Pop from undo stack only */
  undo: () => Resume | null
  /** Pop from redo stack only */
  redo: () => Resume | null
  /** Push current resume to redo stack (used by undo handler) */
  pushRedo: (resume: Resume) => void
  /** Push current resume to undo stack without clearing redo (used by redo handler) */
  pushUndo: (resume: Resume, label?: string) => void
  lastSnapshot: () => ResumeSnapshot | null
  /** Reset stacks and debounce timer (for testing) */
  reset: () => void
}

interface ResumeHistoryComputed {
  canUndo: boolean
  canRedo: boolean
}

const MAX_STACK = 50
const DEBOUNCE_MS = 2000
let lastPushTime = 0
let lastPushKey = ""

function debounceKey(label: string): string {
  return label
}

const computed = createComputed(
  (state: ResumeHistoryState): ResumeHistoryComputed => ({
    canUndo: state.undoStack.length > 0,
    canRedo: state.redoStack.length > 0,
  }),
)

function makeSnapshot(resume: Resume, label: string, opts?: Partial<ResumeSnapshot>): ResumeSnapshot {
  return {
    id: crypto.randomUUID(),
    resume: JSON.parse(JSON.stringify(resume)),
    label,
    timestamp: Date.now(),
    ...opts,
  }
}

export const useResumeHistoryStore = create<ResumeHistoryState & ResumeHistoryComputed>()(
  computed((set, storeGet) => ({
    undoStack: [],
    redoStack: [],

    pushSnapshot: (resume, label, opts) => {
      if (!resume) return

      const now = Date.now()
      const key = debounceKey(label)
      if (key === lastPushKey && now - lastPushTime < DEBOUNCE_MS) return
      lastPushTime = now
      lastPushKey = key

      const state = storeGet()
      set({
        undoStack: [makeSnapshot(resume, label, opts), ...state.undoStack].slice(0, MAX_STACK),
        redoStack: [],
      })
    },

    undo: () => {
      const state = storeGet()
      if (state.undoStack.length === 0) return null
      const [current, ...rest] = state.undoStack
      set({ undoStack: rest })
      return current.resume
    },

    redo: () => {
      const state = storeGet()
      if (state.redoStack.length === 0) return null
      const [next, ...rest] = state.redoStack
      set({ redoStack: rest })
      return next.resume
    },

    pushRedo: (resume) => {
      if (!resume) return
      const state = storeGet()
      set({ redoStack: [makeSnapshot(resume, "撤销"), ...state.redoStack].slice(0, MAX_STACK) })
    },

    pushUndo: (resume, label = "重做") => {
      if (!resume) return
      const state = storeGet()
      set({ undoStack: [makeSnapshot(resume, label), ...state.undoStack].slice(0, MAX_STACK) })
    },

    lastSnapshot: () => {
      return storeGet().undoStack[0] ?? null
    },

    reset: () => {
      lastPushTime = 0
      lastPushKey = ""
      set({ undoStack: [], redoStack: [] })
    },
  })),
)
