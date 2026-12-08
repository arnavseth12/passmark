import { useMemo, useState } from 'react'
import { useApp } from '../lib/store'
import { BLUEPRINTS, getBlueprint } from '../lib/exams'
import { addDays, daysBetween, fmtLong, todayISO } from '../lib/date'
import { Button, Card, OptionCard, Stepper } from './ui'
import { Bubble } from './Bubble'
import { Wordmark } from './Sidebar'

const CAPACITY = [
  { value: 25, label: 'Light', note: 'About 40 minutes a day. Fits around a job.' },
  { value: 40, label: 'Steady', note: 'About an hour a day. The usual pace for a six-week run.' },
  { value: 60, label: 'Heavy', note: 'About 1h 35m a day. For the last few weeks before a retake.' },
]

export function Onboarding() {
  const { actions } = useApp()
  const [step, setStep] = useState(0)
  const [blueprintId, setBlueprintId] = useState('nclex-rn')
  const [examDate, setExamDate] = useState(addDays(todayISO(), 42))
  const [target, setTarget] = useState(70)
  const [daily, setDaily] = useState(40)

  const blueprint = getBlueprint(blueprintId)
  const days = daysBetween(todayISO(), examDate)
  const validDate = days >= 1 && days <= 400

  const progress = useMemo<('full' | 'empty')[]>(
    () => [0, 1, 2].map((i) => (i <= step ? 'full' : 'empty')),
    [step],
  )

  const start = () => {
    actions.startExam({
      name: blueprint.name,
      blueprintId: blueprint.id,
      examDate,
      target,
      dailyQuestions: daily,
      startDate: todayISO(),
      topics: blueprint.topics.map((t, i) => ({ id: `t${i + 1}`, name: t.name, weight: t.weight })),
    })
  }

  return (
    <div className="flex min-h-dvh">
      <div className="flex min-w-0 flex-1 flex-col px-5 py-6 sm:px-10 sm:py-8">
        <Wordmark />

        <div className="mx-auto flex w-full max-w-[560px] flex-1 flex-col justify-center">
          <div className="py-8">
            <div className="flex items-center gap-2" aria-hidden="true">
              {progress.map((state, i) => (
                <Bubble key={i} state={state} size={9} accent={i === step} />
              ))}
              <span className="num ml-2 font-mono text-[11px] text-ink-3">Step {step + 1} of 3</span>
            </div>

            {step === 0 ? (
              <>
                <h1 className="mt-6 text-[30px] leading-[1.2] tracking-[-0.02em] sm:text-[34px]">
                  Which exam are you sitting?
                </h1>
                <p className="mt-2 text-[14px] leading-6 text-ink-2">
                  Pick the closest blueprint. Every weight is editable later, so this only has to be roughly
                  right.
                </p>
                <div className="mt-7 space-y-2" role="radiogroup" aria-label="Exam">
                  {BLUEPRINTS.map((b) => (
                    <OptionCard
                      key={b.id}
                      group="exam"
                      selected={b.id === blueprintId}
                      onClick={() => setBlueprintId(b.id)}
                      title={b.name}
                      note={b.note}
                      meta={`${b.topics.length} topics`}
                    />
                  ))}
                </div>
              </>
            ) : null}

            {step === 1 ? (
              <>
                <h1 className="mt-6 text-[30px] leading-[1.2] tracking-[-0.02em] sm:text-[34px]">
                  When is it, and what do you need?
                </h1>
                <p className="mt-2 text-[14px] leading-6 text-ink-2">
                  The date sets the plan. The target is yours to set, because licensing boards publish a pass
                  decision rather than a percentage.
                </p>

                <div className="mt-7 space-y-5">
                  <div>
                    <label htmlFor="exam-date" className="mb-1.5 block text-[13px] text-ink-2">
                      Exam date
                    </label>
                    <input
                      id="exam-date"
                      type="date"
                      value={examDate}
                      min={addDays(todayISO(), 1)}
                      onChange={(e) => setExamDate(e.target.value)}
                      className="field num max-w-[240px]"
                    />
                    {!validDate ? (
                      <p className="mt-1.5 text-[12px] text-pen">Pick a date between tomorrow and a year out.</p>
                    ) : null}
                  </div>

                  <div className="max-w-[240px]">
                    <Stepper
                      label="Target score (%)"
                      value={target}
                      onChange={setTarget}
                      min={50}
                      max={95}
                      step={1}
                    />
                    <p className="mt-1.5 text-[12px] leading-4 text-ink-3">
                      Most students aim five to ten points above the score they would accept.
                    </p>
                  </div>
                </div>

                <Card className="mt-7 bg-sunk/50 px-4 py-3">
                  <p className="num font-mono text-[11px] leading-5 text-ink-2">
                    {validDate ? days : '—'} days · about {validDate ? (days * daily).toLocaleString() : '—'}{' '}
                    questions at {daily} a day
                  </p>
                  <p className="mt-0.5 text-[12px] leading-5 text-ink-3">
                    You can change any of this later in settings.
                  </p>
                </Card>
              </>
            ) : null}

            {step === 2 ? (
              <>
                <h1 className="mt-6 text-[30px] leading-[1.2] tracking-[-0.02em] sm:text-[34px]">
                  How much can you do in a day?
                </h1>
                <p className="mt-2 text-[14px] leading-6 text-ink-2">
                  This is the daily question budget. Miss a few days and the plan stretches to catch up, up to
                  about 45% more.
                </p>

                <div className="mt-7 space-y-2" role="radiogroup" aria-label="Daily capacity">
                  {CAPACITY.map((option) => (
                    <OptionCard
                      key={option.value}
                      group="capacity"
                      selected={option.value === daily}
                      onClick={() => setDaily(option.value)}
                      title={option.label}
                      note={option.note}
                      meta={`${option.value} questions`}
                    />
                  ))}
                </div>
              </>
            ) : null}
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-line pb-2 pt-5">
            {step > 0 ? (
              <Button variant="ghost" onClick={() => setStep(step - 1)}>
                Back
              </Button>
            ) : (
              <button
                onClick={() => actions.loadDemo()}
                className="text-left text-[12.5px] text-ink-3 underline-offset-4 transition-colors hover:text-ink hover:underline"
              >
                Load six weeks of demo practice instead
              </button>
            )}

            <Button
              variant="primary"
              disabled={step === 1 && !validDate}
              onClick={() => {
                if (step < 2) setStep(step + 1)
                else start()
              }}
            >
              {step === 2 ? 'Build my plan' : 'Continue'}
            </Button>
          </div>
        </div>
      </div>

      <aside className="hidden w-[42%] max-w-[520px] flex-col justify-between border-l border-line bg-sunk px-10 py-10 lg:flex">
        <p className="font-mono text-[11px] leading-4 text-ink-3">A six-week run at a steady pace</p>
        <div className="flex flex-1 items-center justify-center py-8">
          <AnswerSheet />
        </div>
        <div>
          <p className="text-[13px] leading-6 text-ink-2">
            One bubble a day. Filled means practised. The sheet fills in behind you as the exam gets closer.
          </p>
          <p className="num mt-3 font-mono text-[11px] text-ink-3">
            {blueprint.name} · {blueprint.topics.length} topics · {validDate ? `${days} days` : '—'}
          </p>
          <p className="num mt-1 font-mono text-[11px] text-ink-3">
            Exam {validDate ? fmtLong(examDate) : '—'}
          </p>
        </div>
      </aside>
    </div>
  )
}

/** A scanner sheet, drawn in code: the product's world, at the size it deserves. */
function AnswerSheet() {
  const cols = 6
  const rows = 9
  const gap = 38
  const width = cols * gap + 40
  const height = rows * gap + 92

  const filled = new Set([1, 2, 3, 8, 9, 10, 14, 15, 16, 21, 22, 27, 28, 33, 34, 39, 40])

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-auto w-full max-w-[340px]"
      role="img"
      aria-label="A practice sheet with most bubbles filled in and one circled in pen"
    >
      <rect
        x="0.5"
        y="0.5"
        width={width - 1}
        height={height - 1}
        rx="10"
        fill="var(--color-raise)"
        stroke="var(--color-line-2)"
      />
      <text x="20" y="30" fontSize="11" fontFamily="var(--font-mono)" fill="var(--color-ink-3)">
        Practice sheet
      </text>
      <line x1="20" y1="44" x2={width - 20} y2="44" stroke="var(--color-line)" strokeWidth="1" />

      {Array.from({ length: rows }).map((_, r) =>
        Array.from({ length: cols }).map((__, c) => {
          const index = r * cols + c
          const cx = 20 + gap / 2 + c * gap
          const cy = 68 + r * gap + gap / 2
          const isFilled = filled.has(index)
          const isCircled = index === 31
          return (
            <g key={`${r}-${c}`}>
              {isCircled ? (
                <circle cx={cx} cy={cy} r="14" fill="none" stroke="var(--color-pen)" strokeWidth="1.5" />
              ) : null}
              <circle
                cx={cx}
                cy={cy}
                r="7.5"
                fill={isFilled ? 'var(--color-ink)' : 'none'}
                stroke={isFilled ? 'var(--color-ink)' : 'var(--color-line-2)'}
                strokeWidth="1"
              />
            </g>
          )
        }),
      )}
    </svg>
  )
}
