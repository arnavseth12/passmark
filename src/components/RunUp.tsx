import { addDays, daysBetween, fmtLong, fmtShort, parseISO } from '../lib/date'
import { examPhase } from '../lib/stats'
import type { Exam, Session } from '../types'
import { Bubble, BubbleKey, type BubbleState } from './Bubble'

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

/**
 * The run-up to the exam as a scanner sheet: one bubble a day, filled in as
 * the practice gets logged. It is the whole plan in one glance.
 */
export function RunUp({ exam, sessions, today }: { exam: Exam; sessions: Session[]; today: string }) {
  const start = exam.startDate
  const phase = examPhase(exam, today)
  const total = Math.max(1, daysBetween(start, exam.examDate))
  const elapsed = Math.min(total, Math.max(0, daysBetween(start, today)))

  const byDate = new Map<string, number>()
  for (const s of sessions) byDate.set(s.date, (byDate.get(s.date) ?? 0) + s.questions)

  const leadingBlanks = parseISO(start).getDay() === 0 ? 6 : parseISO(start).getDay() - 1

  const practised = [...byDate.entries()].filter(([date, q]) => date >= start && date <= today && q > 0).length
  const totalQuestions = [...byDate.entries()]
    .filter(([date]) => date >= start && date <= today)
    .reduce((sum, [, q]) => sum + q, 0)

  const days: { date: string; state: BubbleState; questions: number }[] = []
  for (let i = 0; i < total; i++) {
    const date = addDays(start, i)
    const questions = byDate.get(date) ?? 0
    let state: BubbleState = 'empty'
    if (date > today) state = 'empty'
    else if (questions > 0) state = questions >= exam.dailyQuestions * 0.6 ? 'full' : 'partial'
    else state = 'missed'
    days.push({ date, state, questions })
  }

  return (
    <section className="card relative overflow-hidden">
      <div className="flex flex-col gap-6 p-5 sm:flex-row sm:items-stretch sm:justify-between sm:p-6">
        <div className="flex max-w-[340px] flex-col justify-center">
          <p className="font-mono text-[11px] leading-4 text-ink-3">The run-up</p>
          <p className="mt-2 text-[19px] leading-6">
            Day {Math.min(elapsed + 1, total)} of {total}
          </p>
          <p className="mt-1 text-[13px] leading-5 text-ink-2">
            {phase === 'today'
              ? 'The exam is today.'
              : phase === 'after'
                ? 'The exam date has passed.'
                : `${total - elapsed} days until ${fmtLong(exam.examDate).split(',')[0]} ${fmtShort(exam.examDate)}.`}
          </p>
          <p className="num mt-2 font-mono text-[11px] leading-4 text-ink-3">
            {practised} of {Math.max(1, elapsed)} days · {totalQuestions.toLocaleString()} questions
          </p>
          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2">
            <BubbleKey state="full">Done</BubbleKey>
            <BubbleKey state="partial">Partial</BubbleKey>
            <BubbleKey state="missed">Missed</BubbleKey>
          </div>
        </div>

        <div className="shrink-0">
          <div className="grid grid-cols-7 gap-2" aria-hidden="true">
            {WEEKDAYS.map((d, i) => (
              <div
                key={`${d}-${i}`}
                className="num grid h-4 place-items-center font-mono text-[10px] text-ink-3"
              >
                {d}
              </div>
            ))}
            {Array.from({ length: leadingBlanks }).map((_, i) => (
              <div key={`blank-${i}`} className="h-7 w-7" />
            ))}
            {days.map((d) => (
              <div key={d.date} className="grid h-7 w-7 place-items-center">
                <Bubble
                  state={d.state}
                  size={13}
                  accent={d.date === today}
                  title={`${fmtLong(d.date)} · ${d.questions} questions`}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
      <p className="border-t border-line px-5 py-3 text-[12px] leading-4 text-ink-3 sm:px-6">
        Each bubble is one day of your capacity. Missed days stretch the days that follow.
      </p>
    </section>
  )
}
