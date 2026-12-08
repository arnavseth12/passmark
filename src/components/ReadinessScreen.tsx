import { useMemo } from 'react'
import { useApp } from '../lib/store'
import { accuracyTrend, leverage, verdictLabel } from '../lib/stats'
import { fmtDuration } from '../lib/date'
import { TrendChart } from './TrendChart'
import { ScoreRuler } from './ScoreRuler'
import { Card, Eyebrow } from './ui'
import { Bubble } from './Bubble'

export function ReadinessScreen({ onLog }: { onLog: (topicId?: string) => void }) {
  const { exam, stats, sessions, readiness, today } = useApp()
  const trend = useMemo(() => accuracyTrend(sessions, 28, today), [sessions, today])
  const levers = useMemo(() => leverage(stats), [stats])

  if (!exam || !readiness) return null

  const bySource = new Map<string, { questions: number; correct: number }>()
  for (const s of sessions) {
    const prev = bySource.get(s.source) ?? { questions: 0, correct: 0 }
    bySource.set(s.source, {
      questions: prev.questions + s.questions,
      correct: prev.correct + s.correct,
    })
  }
  const sources = [...bySource.entries()].sort((a, b) => b[1].questions - a[1].questions)
  const totalMinutes = sessions.reduce((sum, s) => sum + s.minutes, 0)

  const tone =
    readiness.verdict === 'behind'
      ? 'text-pen'
      : readiness.verdict === 'borderline'
        ? 'text-hold'
        : readiness.verdict === 'unknown'
          ? 'text-ink-3'
          : 'text-pass'

  return (
    <div className="space-y-6">
      <header>
        <Eyebrow>Readiness</Eyebrow>
        <h1 className="mt-1.5 text-[28px] leading-9 tracking-[-0.015em]">A projection, not a promise</h1>
        <p className="mt-1 max-w-[620px] text-[14px] leading-6 text-ink-2">
          Built from every question you have logged. The band around the number is how much to trust it at
          your current volume.
        </p>
      </header>

      <ScoreRuler readiness={readiness} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6">
          <Card className="p-5">
            <div className="flex items-baseline justify-between">
              <div>
                <p className="text-[14px] font-medium">Accuracy over the last four weeks</p>
                <p className="text-[12px] leading-5 text-ink-3">Rolling seven-day average, one point a day</p>
              </div>
              <p className={`text-[13px] font-medium ${tone}`}>{verdictLabel(readiness.verdict)}</p>
            </div>
            <div className="mt-4">
              <TrendChart points={trend} target={readiness.target} />
            </div>
            <div className="mt-1 flex items-center gap-4 text-[11px] text-ink-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-[2px] w-4 rounded-full bg-ink" aria-hidden="true" />
                Rolling accuracy
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="h-0 w-4 border-t border-dashed border-pen"
                  aria-hidden="true"
                />
                Target {readiness.target}
              </span>
            </div>
          </Card>

          <Card className="overflow-hidden">
            <div className="border-b border-line px-5 py-3.5">
              <p className="text-[14px] font-medium">What moves this most</p>
              <p className="text-[12px] leading-5 text-ink-3">
                Each is the projected gain if that topic reached 85% mastery.
              </p>
            </div>
            {levers.length === 0 ? (
              <p className="px-5 py-6 text-[13px] text-ink-3">
                Nothing left to gain in the model. Every topic is near its ceiling.
              </p>
            ) : (
              <ul>
                {levers.map((l) => (
                  <li key={l.topicId} className="border-b border-line last:border-0">
                    <button
                      onClick={() => onLog(l.topicId)}
                      className="flex w-full items-center gap-3 px-5 py-3 text-left transition-colors duration-[120ms] hover:bg-sunk/60"
                    >
                      <Bubble state={l.mastery >= 0.65 ? 'partial' : 'empty'} size={9} />
                      <span className="min-w-0 flex-1 truncate text-[13.5px]">{l.name}</span>
                      <span className="num font-mono text-[11px] text-ink-3">{Math.round(l.mastery * 100)}% now</span>
                      <span className="num w-[62px] shrink-0 text-right font-mono text-[12px] text-ink">
                        +{l.gain.toFixed(1)} pts
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="p-5">
            <Eyebrow>Coverage</Eyebrow>
            <p className="mt-1 text-[12px] leading-5 text-ink-2">
              {Math.round(readiness.coverage * 100)}% of the exam has 45 or more attempts behind it.
            </p>
            <ul className="mt-4 space-y-2.5">
              {[...stats]
                .sort((a, b) => b.weightShare - a.weightShare)
                .map((s) => (
                  <li key={s.topic.id}>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-[12px] text-ink-2">{s.topic.name}</span>
                      <span className="num shrink-0 font-mono text-[10px] text-ink-3">
                        {s.covered ? s.attempts : `${s.attempts}/45`}
                      </span>
                    </div>
                    <div className="mt-1 h-[3px] overflow-hidden rounded-full bg-sunk">
                      <div
                        className={`h-full rounded-full ${s.covered ? 'bg-ink-2' : 'bg-pen'}`}
                        style={{
                          width: `${Math.min(100, (s.attempts / 45) * 100)}%`,
                          opacity: s.attempts > 0 ? 1 : 0,
                        }}
                      />
                    </div>
                  </li>
                ))}
            </ul>
          </Card>

          <Card className="p-5">
            <Eyebrow>Where the questions came from</Eyebrow>
            <ul className="mt-3 space-y-2.5">
              {sources.length === 0 ? (
                <li className="text-[12px] text-ink-3">Nothing logged yet.</li>
              ) : (
                sources.map(([name, v]) => (
                  <li key={name} className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-[13px] text-ink-2">{name}</span>
                    <span className="num shrink-0 font-mono text-[11px] text-ink-3">
                      {v.questions} q · {Math.round((v.correct / Math.max(1, v.questions)) * 100)}%
                    </span>
                  </li>
                ))
              )}
            </ul>
            <div className="mt-4 border-t border-line pt-3">
              <div className="flex items-baseline justify-between">
                <span className="text-[13px] text-ink-2">Time logged</span>
                <span className="num font-mono text-[13px]">{fmtDuration(totalMinutes)}</span>
              </div>
            </div>
          </Card>
        </div>
      </div>

      <Card className="p-5">
        <details>
          <summary className="cursor-pointer text-[13px] font-medium text-ink-2 hover:text-ink">
            How this number is calculated
          </summary>
          <div className="mt-3 space-y-2 text-[13px] leading-6 text-ink-2">
            <p>
              Each topic gets a mastery figure: your correct answers over attempts, pulled toward 62% by
              eight pseudo-attempts so a single good set does not read as mastery. Topics are then weighted
              by their share of the exam and summed. That is the projected score.
            </p>
            <p>
              The band is 9 points until 75 logged questions, 5 until 250, and 3 after that. It is a
              statement about sample size, not a confidence interval in the statistical sense.
            </p>
            <p>
              Pace compares the questions you have actually sat with the daily capacity you set, multiplied
              by the days since you started. The plan stretches up to 45% when that ratio falls.
            </p>
            <p className="text-ink-3">
              Your target is the score you set for yourself, not an official cut score. Licensing boards do
              not publish a percentage pass mark.
            </p>
          </div>
        </details>
      </Card>
    </div>
  )
}
