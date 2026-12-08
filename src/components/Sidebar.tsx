import { CalendarDays, CircleDot, Gauge, History, List, Plus, Settings2 } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useApp } from '../lib/store'
import { fmtShort } from '../lib/date'
import { daysToExam, examPhase } from '../lib/stats'
import { Button } from './ui'

export type Route = 'today' | 'plan' | 'topics' | 'score' | 'history'

export const NAV: { id: Route; label: string; Icon: LucideIcon }[] = [
  { id: 'today', label: 'Today', Icon: CircleDot },
  { id: 'plan', label: 'Plan', Icon: CalendarDays },
  { id: 'topics', label: 'Topics', Icon: List },
  { id: 'score', label: 'Readiness', Icon: Gauge },
  { id: 'history', label: 'History', Icon: History },
]

export function Mark({ size = 24 }: { size?: number }) {
  return (
    <span
      className="grid shrink-0 place-items-center rounded-full border border-ink"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <span className="block rounded-full bg-pen" style={{ width: size * 0.33, height: size * 0.33 }} />
    </span>
  )
}

export function Wordmark() {
  return (
    <div className="flex items-center gap-2.5">
      <Mark />
      <span className="text-[15px] font-medium tracking-[-0.01em]">Passmark</span>
    </div>
  )
}

export function Sidebar({
  route,
  onRoute,
  onLog,
  onSettings,
}: {
  route: Route
  onRoute: (r: Route) => void
  onLog: () => void
  onSettings: () => void
}) {
  const { exam, today } = useApp()
  if (!exam) return null
  const daysLeft = daysToExam(exam, today)
  const phase = examPhase(exam, today)

  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] flex-col border-r border-line bg-paper px-4 py-5 md:flex">
      <div className="px-2">
        <Wordmark />
      </div>

      <div className="mt-6">
        <Button variant="primary" className="w-full justify-start" onClick={onLog}>
          <Plus size={16} strokeWidth={1.5} />
          Log a session
        </Button>
      </div>

      <nav className="mt-6 flex flex-col gap-0.5" aria-label="Main">
        {NAV.map(({ id, label, Icon }) => {
          const active = id === route
          return (
            <button
              key={id}
              onClick={() => onRoute(id)}
              aria-current={active ? 'page' : undefined}
              className={`flex h-9 items-center gap-2.5 rounded-control px-2.5 text-[13.5px] transition-colors duration-[120ms] ${
                active ? 'bg-sunk text-ink' : 'text-ink-2 hover:bg-sunk hover:text-ink'
              }`}
            >
              <Icon size={16} strokeWidth={1.5} className="shrink-0" />
              <span className="flex-1 text-left">{label}</span>
              {active ? <span className="h-1.5 w-1.5 rounded-full bg-pen" aria-hidden="true" /> : null}
            </button>
          )
        })}
      </nav>

      <div className="mt-auto">
        <div className="rounded-card border border-line bg-raise p-3">
          <p className="font-mono text-[10px] leading-4 text-ink-3">Exam</p>
          <p className="mt-0.5 truncate text-[13px] leading-5">{exam.name}</p>
          <p className="num mt-0.5 font-mono text-[11px] leading-4 text-ink-2">
            {phase === 'today' ? 'today' : phase === 'after' ? 'ended' : `${daysLeft} days`} ·{' '}
            {fmtShort(exam.examDate)}
          </p>
          <button
            onClick={onSettings}
            className="mt-2 flex items-center gap-1.5 text-[12px] text-ink-3 transition-colors hover:text-ink"
          >
            <Settings2 size={13} strokeWidth={1.5} />
            Settings
          </button>
        </div>
        <p className="mt-3 px-1 font-mono text-[10px] leading-4 text-ink-3">Local only · stored in this browser</p>
      </div>
    </aside>
  )
}

export function MobileHeader({ onLog }: { onLog: () => void }) {
  const { exam, today } = useApp()
  if (!exam) return null
  const daysLeft = daysToExam(exam, today)
  const phase = examPhase(exam, today)

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-line bg-paper/95 px-4 backdrop-blur md:hidden">
      <Wordmark />
      <div className="flex items-center gap-3">
        <span className="num font-mono text-[11px] text-ink-2">
          {phase === 'today' ? 'today' : phase === 'after' ? 'ended' : `${daysLeft}d`}
        </span>
        <Button size="sm" variant="primary" onClick={onLog} aria-label="Log a session">
          <Plus size={15} strokeWidth={1.5} />
          Log
        </Button>
      </div>
    </header>
  )
}

export function MobileTabs({ route, onRoute }: { route: Route; onRoute: (r: Route) => void }) {
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-20 flex border-t border-line bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      aria-label="Main"
    >
      {NAV.map(({ id, label, Icon }) => {
        const active = id === route
        return (
          <button
            key={id}
            onClick={() => onRoute(id)}
            aria-current={active ? 'page' : undefined}
            className={`flex flex-1 flex-col items-center gap-1 py-2.5 text-[10px] transition-colors duration-[120ms] ${
              active ? 'text-ink' : 'text-ink-3'
            }`}
          >
            <Icon size={18} strokeWidth={1.5} />
            {label}
          </button>
        )
      })}
    </nav>
  )
}
