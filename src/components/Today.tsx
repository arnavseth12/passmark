import { useMemo } from 'react'
import { ChevronRight, Plus, Trash2 } from 'lucide-react'
import { useApp } from '../lib/store'
import { daysBetween, fmtDuration, fmtLong, fmtShort } from '../lib/date'
import { planDay } from '../lib/scheduler'
import { daysToExam, examPhase, verdictLabel } from '../lib/stats'
import { Bubble } from './Bubble'
import { Card, Eyebrow } from './ui'
import { RunUp } from './RunUp'
import type { Route } from './Sidebar'

export function Today({
  onLog,
  onRoute,
  onOpenSession,
}: {
  onLog: (topicId?: string) => void
  onRoute: (r: Route) => void
  onOpenSession: (id: string) => void
}) {
  const { exam, sessions, readiness, today, actions } = useApp()
  const plan = useMemo(() => (exam ? planDay(exam, sessions, today) : null), [exam, sessions, today])

  if (!exam || !plan || !readiness) return null

  const phase = examPhase(exam, today)
  const daysLeft = daysToExam(exam, today)
  const loggedToday = new Map<string, number>()
  for (const s of sessions) {
    if (s.date === today) loggedToday.set(s.topicId, (loggedToday.get(s.topicId) ?? 0) + s.questions)
  }

  const todaySessions = sessions.filter((s) => s.date === today)
  const doneQuestions = todaySessions.reduce((sum, s) => sum + s.questions, 0)

  const weekSessions = sessions.filter((s) => {
    const d = daysBetween(s.date, today)
    return d >= 0 && d < 7
  })
  const weekQuestions = weekSessions.reduce((sum, s) => sum + s.questions, 0)
  const weekMinutes = weekSessions.reduce((sum, s) => sum + s.minutes, 0)
  const weekDays = new Set(weekSessions.map((s) => s.date)).size

  const recent = [...sessions].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)).slice(0, 4)
  const topicName = (id: string) => exam.topics.find((t) => t.id === id)?.name ?? 'Removed topic'

  return (
    <div className="space-y-6">
      <header>
        <Eyebrow>
          {exam.name} ·{' '}
          {phase === 'today'
            ? 'exam is today'
            : phase === 'after'
              ? 'exam has passed'
              : `${daysLeft} days out`}
        </Eyebrow>
        <h1 className="mt-1.5 text-[28px] leading-9 tracking-[-0.015em]">{fmtLong(today)}</h1>
        <p className="mt-1 text-[14px] leading-6 text-ink-2">
          {plan.blocks.length} {plan.blocks.length === 1 ? 'block' : 'blocks'}, {plan.questions} questions
          {doneQuestions > 0 ? ` · ${doneQuestions} logged` : ''}
        </p>
      </header>

      <RunUp exam={exam} sessions={sessions} today={today} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-6">
          <Card className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
              <div>
                <h2 className="text-[14px] font-medium">Today's blocks</h2>
                <p className="font-mono text-[11px] leading-4 text-ink-3">
                  {plan.minutes} minutes planned
                </p>
              </div>
              <button
                onClick={() => onLog()}
                className="flex items-center gap-1 text-[13px] text-ink-2 transition-colors hover:text-ink"
              >
                <Plus size={14} strokeWidth={1.5} />
                Log
              </button>
            </div>

            {plan.blocks.length === 0 ? (
              <p className="px-5 py-8 text-[13px] text-ink-3">
                {phase === 'today'
                  ? 'The exam is today. There is nothing left to plan — go and sit it.'
                  : phase === 'after'
                    ? 'The exam date has passed. Set a new date in settings to start another run.'
                    : 'Nothing is planned for today. Add a topic in Topics to get a block.'}
              </p>
            ) : (
              <ul>
                {plan.blocks.map((block, i) => {
                  const logged = loggedToday.get(block.topicId) ?? 0
                  const state = logged >= block.questions ? 'full' : logged > 0 ? 'partial' : 'empty'
                  const firstOpen = plan.blocks.findIndex(
                    (b) => (loggedToday.get(b.topicId) ?? 0) < b.questions,
                  )
                  return (
                    <li key={`${block.topicId}-${i}`} className="border-b border-line last:border-0">
                      <button
                        onClick={() => onLog(block.topicId)}
                        className="group flex w-full items-center gap-4 px-5 py-3.5 text-left transition-colors duration-[120ms] hover:bg-sunk/60"
                      >
                        <Bubble state={state} size={14} accent={i === firstOpen} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[14px] leading-5">{block.topicName}</p>
                          <p className="font-mono text-[11px] leading-4 text-ink-3">
                            {block.kind === 'review' ? 'review' : 'focus'}
                            {logged > 0 ? ` · ${logged} of ${block.questions} logged` : ''}
                          </p>
                        </div>
                        <span className="num shrink-0 text-right font-mono text-[12px] leading-4 text-ink-2">
                          {block.questions} q<br />
                          <span className="text-ink-3">{block.minutes} min</span>
                        </span>
                        <ChevronRight
                          size={15}
                          strokeWidth={1.5}
                          className="shrink-0 text-ink-3 transition-colors group-hover:text-ink"
                        />
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </Card>

          <section>
            <div className="mb-2 flex items-baseline justify-between px-1">
              <h2 className="text-[14px] font-medium">Recent sessions</h2>
              <button
                onClick={() => onRoute('history')}
                className="text-[12px] text-ink-3 transition-colors hover:text-ink"
              >
                All sessions
              </button>
            </div>
            <Card className="overflow-hidden">
              {recent.length === 0 ? (
                <p className="px-5 py-6 text-[13px] leading-5 text-ink-3">
                  Nothing logged yet. Your first session sets the baseline for everything else.
                </p>
              ) : (
                <ul>
                  {recent.map((s) => (
                    <li
                      key={s.id}
                      className="group flex items-center gap-3 border-b border-line px-4 py-2.5 last:border-0"
                    >
                      <Bubble state={s.correct / s.questions >= 0.7 ? 'full' : 'partial'} size={9} />
                      <button
                        onClick={() => onOpenSession(s.id)}
                        className="min-w-0 flex-1 truncate text-left text-[13px] hover:underline"
                      >
                        {topicName(s.topicId)}
                      </button>
                      <span className="num shrink-0 font-mono text-[11px] text-ink-3">
                        {fmtShort(s.date)} · {s.correct}/{s.questions}
                      </span>
                      <button
                        onClick={() => actions.deleteSession(s.id)}
                        aria-label={`Delete session on ${fmtShort(s.date)}`}
                        className="shrink-0 text-ink-3 transition-opacity hover:text-pen focus-visible:opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100"
                      >
                        <Trash2 size={14} strokeWidth={1.5} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </section>
        </div>

        <aside className="space-y-6">
          <Card className="p-5">
            <Eyebrow>Readiness</Eyebrow>
            <div className="mt-1 flex items-baseline gap-1">
              <span className="num font-display text-[40px] leading-none tracking-[-0.015em]">
                {readiness.verdict === 'unknown' ? '—' : Math.round(readiness.projected)}
              </span>
              <span className="num font-display text-[20px] leading-none text-ink-3">%</span>
            </div>
            <p
              className={`mt-2 text-[13px] font-medium ${
                readiness.verdict === 'behind'
                  ? 'text-pen'
                  : readiness.verdict === 'borderline'
                    ? 'text-hold'
                    : readiness.verdict === 'unknown'
                      ? 'text-ink-3'
                      : 'text-pass'
              }`}
            >
              {verdictLabel(readiness.verdict)}
            </p>
            <p className="mt-1 text-[12px] leading-5 text-ink-2">
              Target {readiness.target}%. {readiness.attempts} questions logged.
            </p>
            <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-sunk">
              <div
                className="h-full rounded-full bg-ink"
                style={{ width: `${Math.min(100, Math.max(0, readiness.projected))}%` }}
              />
            </div>
            <button
              onClick={() => onRoute('score')}
              className="mt-4 text-[12.5px] text-ink-2 transition-colors hover:text-ink"
            >
              How this is calculated
            </button>
          </Card>

          <Card className="p-5">
            <Eyebrow>Last seven days</Eyebrow>
            <dl className="mt-3 space-y-2.5">
              <div className="flex items-baseline justify-between">
                <dt className="text-[13px] text-ink-2">Questions</dt>
                <dd className="num font-mono text-[13px]">{weekQuestions}</dd>
              </div>
              <div className="flex items-baseline justify-between">
                <dt className="text-[13px] text-ink-2">Time</dt>
                <dd className="num font-mono text-[13px]">{fmtDuration(weekMinutes)}</dd>
              </div>
              <div className="flex items-baseline justify-between">
                <dt className="text-[13px] text-ink-2">Days practised</dt>
                <dd className="num font-mono text-[13px]">{weekDays} of 7</dd>
              </div>
              <div className="flex items-baseline justify-between">
                <dt className="text-[13px] text-ink-2">Daily average</dt>
                <dd className="num font-mono text-[13px]">{Math.round(weekQuestions / 7)}</dd>
              </div>
            </dl>
            <p className="mt-4 border-t border-line pt-3 text-[11px] leading-4 text-ink-3">
              {weekDays >= 5
                ? 'A steady week. The plan keeps the same budget until you miss two days in a row.'
                : 'Two or more quiet days and the plan stretches the following ones to catch up.'}
            </p>
          </Card>
        </aside>
      </div>
    </div>
  )
}
