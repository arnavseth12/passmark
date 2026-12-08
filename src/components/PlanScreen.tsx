import { useMemo, useState } from 'react'
import { useApp } from '../lib/store'
import { fmtDuration, fmtLong, fmtShort, fmtWeekday } from '../lib/date'
import { MINUTES_PER_QUESTION, projectRun } from '../lib/scheduler'
import { daysToExam, examPhase } from '../lib/stats'
import { Bubble } from './Bubble'
import { Card, Eyebrow, Segmented } from './ui'

export function PlanScreen({ onLog }: { onLog: (topicId?: string) => void }) {
  const { exam, sessions, today, actions } = useApp()
  const [horizon, setHorizon] = useState(28)
  const phase = exam ? examPhase(exam, today) : 'before'
  const daysLeft = exam ? daysToExam(exam, today) : 0

  // The totals cover the whole run, not just the part of it on screen.
  const fullRun = useMemo(
    () => (exam ? projectRun(exam, sessions, Math.max(1, daysLeft), today) : []),
    [exam, sessions, daysLeft, today],
  )
  const run = fullRun.slice(0, horizon)

  if (!exam) return null

  const totalQuestions = fullRun.reduce((sum, d) => sum + d.questions, 0)
  const totalMinutes = fullRun.reduce((sum, d) => sum + d.minutes, 0)
  const restDays = Math.max(0, daysLeft - run.length)

  return (
    <div className="space-y-6">
      <header>
        <Eyebrow>Plan</Eyebrow>
        <h1 className="mt-1.5 text-[28px] leading-9 tracking-[-0.015em]">
          {daysLeft} days, {totalQuestions} questions
        </h1>
        <p className="mt-1 max-w-[620px] text-[14px] leading-6 text-ink-2">
          {phase === 'after'
            ? 'The exam date has passed, so there is nothing left to project. Set a new date in settings to start another run.'
            : phase === 'today'
              ? 'The exam is today, so there is nothing left to plan. This is the run as it stood.'
              : 'Projected from your current accuracy, so it moves as you log. Days you miss stretch the days that follow rather than piling up as one impossible backlog.'}
        </p>
      </header>

      <Card className="p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[13px] font-medium">Daily capacity</p>
            <p className="text-[12px] leading-5 text-ink-3">
              {exam.dailyQuestions} questions is about{' '}
              {fmtDuration(Math.round(exam.dailyQuestions * MINUTES_PER_QUESTION))} a day. The plan stretches
              when you fall behind it.
            </p>
          </div>
          <div className="w-full sm:w-[260px]">
            <Segmented
              label="Daily capacity"
              value={exam.dailyQuestions}
              onChange={(v) => actions.updateExam({ dailyQuestions: v })}
              options={[
                { value: 25, label: 'Light', note: '25' },
                { value: 40, label: 'Steady', note: '40' },
                { value: 60, label: 'Heavy', note: '60' },
              ]}
            />
          </div>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <p className="text-[14px] font-medium">The run-up</p>
          <p className="num font-mono text-[11px] text-ink-3">
            {totalQuestions} q · {fmtDuration(totalMinutes)}
          </p>
        </div>

        <ul>
          {run.map((day) => {
            const isToday = day.date === today
            return (
              <li
                key={day.date}
                className={`border-b border-line last:border-0 ${isToday ? 'bg-sunk/50' : ''}`}
              >
                <button
                  onClick={() => onLog(day.blocks[0]?.topicId)}
                  className="flex w-full items-center gap-4 px-5 py-3 text-left transition-colors duration-[120ms] hover:bg-sunk/70"
                >
                  <div className="w-[62px] shrink-0">
                    <p className={`text-[13px] leading-5 ${isToday ? 'font-medium' : ''}`}>
                      {isToday ? 'Today' : fmtWeekday(day.date)}
                    </p>
                    <p className="num font-mono text-[11px] leading-4 text-ink-3">{fmtShort(day.date)}</p>
                  </div>

                  <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
                    {day.blocks.map((b, i) => (
                      <span
                        key={`${b.topicId}-${i}`}
                        className="inline-flex items-center gap-1.5 text-[12.5px] text-ink-2"
                      >
                        <Bubble state="empty" size={8} />
                        <span className="truncate">{b.topicName}</span>
                      </span>
                    ))}
                  </div>

                  <p className="num w-[72px] shrink-0 text-right font-mono text-[12px] text-ink-2">
                    {day.questions} q
                    <span className="block text-ink-3">{day.minutes} min</span>
                  </p>
                </button>
              </li>
            )
          })}
        </ul>

        <div className="border-t border-line bg-sunk/40 px-5 py-4">
          <div className="flex items-center gap-4">
            <Bubble state="full" size={11} />
            <div className="flex-1">
              <p className="text-[13px] font-medium">Exam day</p>
              <p className="num font-mono text-[11px] text-ink-3">{fmtLong(exam.examDate)}</p>
            </div>
            <p className="num font-mono text-[11px] text-ink-3">
              {restDays > 0 ? `${restDays} more days beyond this view` : 'end of the run'}
            </p>
          </div>
        </div>
      </Card>

      <div className="flex items-center justify-between px-1">
        <p className="text-[12px] leading-5 text-ink-3">
          Projected days assume you sit each block at your current accuracy.
        </p>
        {daysLeft > 28 ? (
          <button
            onClick={() => setHorizon(horizon === 28 ? 90 : 28)}
            className="text-[12px] text-ink-2 transition-colors hover:text-ink"
          >
            {horizon === 28 ? 'Show more days' : 'Show fewer days'}
          </button>
        ) : null}
      </div>

      <p className="px-1 font-mono text-[11px] leading-4 text-ink-3">
        Plan started {fmtShort(exam.startDate)} · exam {fmtShort(exam.examDate)}
      </p>
    </div>
  )
}
