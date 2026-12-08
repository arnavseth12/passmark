import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type { AppState, Exam, Session, Topic } from '../types'
import { DEFAULT_SOURCES } from './exams'
import { buildDemo } from './demo'
import { parseISO, toISO, todayISO } from './date'
import { computeReadiness, topicStats, type Readiness, type TopicStat } from './stats'

const STORAGE_KEY = 'passmark.v1'

const EMPTY: AppState = {
  version: 1,
  onboarded: false,
  exam: null,
  sessions: [],
  sources: DEFAULT_SOURCES,
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * A real calendar date in the one format the app reads. A type check alone is
 * not enough: "2026-13-45" is a string, and the date formatters would produce
 * NaN from it.
 */
function isISODate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  return toISO(parseISO(value)) === value
}

function isTopic(value: unknown): value is Topic {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    value.id.length > 0 &&
    typeof value.name === 'string' &&
    typeof value.weight === 'number' &&
    Number.isFinite(value.weight) &&
    value.weight >= 0
  )
}

function isExam(value: unknown): value is Exam {
  if (!isRecord(value)) return false
  if (!Array.isArray(value.topics) || value.topics.length === 0) return false
  if (!value.topics.every(isTopic)) return false
  return (
    typeof value.name === 'string' &&
    typeof value.blueprintId === 'string' &&
    isISODate(value.examDate) &&
    isISODate(value.startDate) &&
    typeof value.target === 'number' &&
    Number.isFinite(value.target) &&
    value.target >= 0 &&
    value.target <= 100 &&
    typeof value.dailyQuestions === 'number' &&
    Number.isFinite(value.dailyQuestions) &&
    value.dailyQuestions > 0
  )
}

function isSession(value: unknown): value is Session {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    isISODate(value.date) &&
    typeof value.topicId === 'string' &&
    typeof value.questions === 'number' &&
    Number.isFinite(value.questions) &&
    value.questions >= 1 &&
    typeof value.correct === 'number' &&
    Number.isFinite(value.correct) &&
    value.correct >= 0 &&
    value.correct <= value.questions &&
    typeof value.minutes === 'number' &&
    Number.isFinite(value.minutes) &&
    value.minutes >= 0 &&
    typeof value.source === 'string'
  )
}

/**
 * Anything that reaches state is checked here first. A hand-edited export, a
 * half-written storage entry or a file from another app is rejected whole
 * rather than reaching a screen that assumes an exam has topics.
 */
export function sanitiseState(raw: unknown): AppState | null {
  if (!isRecord(raw) || raw.version !== 1) return null

  const exam = isExam(raw.exam) ? raw.exam : null
  const sessions = Array.isArray(raw.sessions) ? raw.sessions.filter(isSession) : []
  const sources = Array.isArray(raw.sources)
    ? raw.sources.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
    : []

  return {
    version: 1,
    onboarded: exam !== null && raw.onboarded === true,
    exam,
    sessions: exam ? sessions.filter((s) => exam.topics.some((t) => t.id === s.topicId)) : [],
    sources: sources.length > 0 ? sources : DEFAULT_SOURCES,
  }
}

function load(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return EMPTY
    return sanitiseState(JSON.parse(raw)) ?? EMPTY
  } catch {
    return EMPTY
  }
}

/**
 * Stricter than reading storage: an imported file has to be a real export, or
 * a bad paste would quietly replace what is already here. Individual sessions
 * that fail validation are dropped rather than rejecting the whole file.
 */
function parseExport(raw: string): AppState | null {
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!isRecord(parsed) || parsed.version !== 1 || !isExam(parsed.exam)) return null
    return sanitiseState(parsed)
  } catch {
    return null
  }
}

function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `s-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

type Actions = {
  startExam: (exam: Exam) => void
  updateExam: (patch: Partial<Exam>) => void
  setTopics: (topics: Topic[]) => void
  logSession: (session: Omit<Session, 'id'>) => void
  deleteSession: (id: string) => void
  clearSessions: () => void
  loadDemo: () => void
  reset: () => void
  exportJSON: () => string
  canImport: (raw: string) => boolean
  importJSON: (raw: string) => boolean
}

type Ctx = {
  state: AppState
  exam: Exam | null
  sessions: Session[]
  sources: string[]
  stats: TopicStat[]
  readiness: Readiness | null
  today: string
  actions: Actions
}

const AppContext = createContext<Ctx | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => load())
  const [today] = useState(() => todayISO())
  const stateRef = useRef(state)
  stateRef.current = state

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // Storage full or blocked. The app still works for this session.
    }
  }, [state])

  const update = useCallback((fn: (prev: AppState) => AppState) => setState(fn), [])

  const actions = useMemo<Actions>(
    () => ({
      startExam: (exam) =>
        update((prev) => ({
          ...prev,
          exam: { ...exam, startDate: exam.startDate || todayISO() },
          onboarded: true,
          sessions: [],
        })),
      updateExam: (patch) =>
        update((prev) => (prev.exam ? { ...prev, exam: { ...prev.exam, ...patch } } : prev)),
      setTopics: (topics) =>
        update((prev) => (prev.exam ? { ...prev, exam: { ...prev.exam, topics } } : prev)),
      logSession: (session) =>
        update((prev) => ({
          ...prev,
          sessions: [...prev.sessions, { ...session, id: newId() }],
        })),
      deleteSession: (id) =>
        update((prev) => ({ ...prev, sessions: prev.sessions.filter((s) => s.id !== id) })),
      clearSessions: () => update((prev) => ({ ...prev, sessions: [] })),
      loadDemo: () => setState(buildDemo()),
      reset: () => setState(EMPTY),
      exportJSON: () => JSON.stringify(stateRef.current, null, 2),
      canImport: (raw) => parseExport(raw) !== null,
      importJSON: (raw) => {
        const next = parseExport(raw)
        if (!next) return false
        setState(next)
        return true
      },
    }),
    [update],
  )

  const stats = useMemo(
    () => (state.exam ? topicStats(state.exam.topics, state.sessions, today) : []),
    [state.exam, state.sessions, today],
  )

  const readiness = useMemo(
    () => (state.exam ? computeReadiness(state.exam, stats, today) : null),
    [state.exam, stats, today],
  )

  const value = useMemo<Ctx>(
    () => ({
      state,
      exam: state.exam,
      sessions: state.sessions,
      sources: state.sources,
      stats,
      readiness,
      today,
      actions,
    }),
    [state, stats, readiness, today, actions],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp(): Ctx {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside AppProvider')
  return ctx
}
