import { useEffect, useMemo, useState } from 'react'
import { useApp } from '../lib/store'
import { computeReadiness, topicStats } from '../lib/stats'
import { todayISO } from '../lib/date'
import { MINUTES_PER_QUESTION, roundTo5 } from '../lib/scheduler'
import { Button, Chip, Sheet, Stepper } from './ui'
import { Bubble } from './Bubble'

export function LogSheet({
  open,
  onClose,
  initialTopic,
}: {
  open: boolean
  onClose: () => void
  initialTopic: string | null
}) {
  const { exam, sessions, sources, actions, today } = useApp()
  const [topicId, setTopicId] = useState('')
  const [date, setDate] = useState(today)
  const [questions, setQuestions] = useState(20)
  const [correct, setCorrect] = useState(15)
  const [source, setSource] = useState(sources[0] ?? 'UWorld')

  useEffect(() => {
    if (!open || !exam) return
    setTopicId(initialTopic ?? exam.topics[0]?.id ?? '')
    setDate(todayISO())
    setQuestions(20)
    setCorrect(15)
    setSource(sources[0] ?? 'UWorld')
  }, [open, initialTopic, exam, sources])

  useEffect(() => {
    if (correct > questions) setCorrect(questions)
  }, [questions, correct])

  const minutes = roundTo5(questions * MINUTES_PER_QUESTION)
  const accuracy = questions > 0 ? correct / questions : 0

  const preview = useMemo(() => {
    if (!exam || !topicId) return null
    const before = topicStats(exam.topics, sessions, date)
    const draft = {
      id: 'preview',
      date,
      topicId,
      questions,
      correct,
      minutes,
      source,
    }
    const after = topicStats(exam.topics, [...sessions, draft], date)
    const topicBefore = before.find((s) => s.topic.id === topicId)
    const topicAfter = after.find((s) => s.topic.id === topicId)
    const readyBefore = computeReadiness(exam, before, date)
    const readyAfter = computeReadiness(exam, after, date)
    return {
      masteryBefore: topicBefore?.mastery ?? 0,
      masteryAfter: topicAfter?.mastery ?? 0,
      delta: readyAfter.projected - readyBefore.projected,
      isFirst: (topicBefore?.attempts ?? 0) === 0,
    }
  }, [exam, sessions, topicId, date, questions, correct, minutes, source])

  if (!exam) return null

  const valid = questions >= 1 && correct <= questions && topicId !== ''

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Log a session"
      description="Questions you have already sat. It only takes the numbers."
      footer={
        <div className="flex items-center justify-between gap-3">
          <p className="num font-mono text-[11px] leading-4 text-ink-3">
            {questions} q · {minutes} min · {Math.round(accuracy * 100)}%
          </p>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button
              variant="primary"
              disabled={!valid}
              onClick={() => {
                actions.logSession({ date, topicId, questions, correct, minutes, source })
                onClose()
              }}
            >
              Log session
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-5">
        <div>
          <span className="mb-2 block text-[13px] text-ink-2">Topic</span>
          <div className="flex flex-wrap gap-1.5">
            {exam.topics.map((t) => (
              <Chip key={t.id} selected={t.id === topicId} onClick={() => setTopicId(t.id)}>
                <Bubble state={t.id === topicId ? 'full' : 'empty'} size={8} />
                {t.name}
              </Chip>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Stepper label="Questions" value={questions} onChange={setQuestions} min={1} max={200} step={5} />
          <Stepper label="Correct" value={correct} onChange={setCorrect} min={0} max={questions} step={1} />
        </div>

        <div>
          <span className="mb-2 block text-[13px] text-ink-2">Source</span>
          <div className="flex flex-wrap gap-1.5">
            {[...sources, 'Other'].map((s) => (
              <Chip key={s} selected={source === s} onClick={() => setSource(s)}>
                {s}
              </Chip>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="session-date" className="mb-1.5 block text-[13px] text-ink-2">
            Date
          </label>
          <input
            id="session-date"
            type="date"
            value={date}
            max={today}
            onChange={(e) => setDate(e.target.value || today)}
            className="field num max-w-[200px]"
          />
          <p className="mt-1.5 text-[12px] leading-4 text-ink-3">
            Backdate it if you practised yesterday and forgot to log.
          </p>
        </div>

        {preview ? (
          <div className="rounded-card border border-line bg-sunk/60 px-4 py-3">
            <p className="font-mono text-[10.5px] leading-4 text-ink-3">What this changes</p>
            {preview.isFirst ? (
              <p className="mt-1 text-[13px] leading-5 text-ink-2">
                This is the first data on this topic. It starts at 62% and moves from there.
              </p>
            ) : (
              <p className="num mt-1 font-mono text-[12px] leading-5 text-ink-2">
                Mastery {preview.masteryBefore > 0 ? (preview.masteryBefore * 100).toFixed(1) : '62.0'}% →{' '}
                <span className="text-ink">{(preview.masteryAfter * 100).toFixed(1)}%</span>
                {'  ·  '}
                {Math.abs(preview.delta) < 0.05 ? (
                  <span>too small to move the projection yet</span>
                ) : (
                  <span>
                    projected{' '}
                    <span className="text-ink">
                      {preview.delta > 0 ? '+' : ''}
                      {preview.delta.toFixed(1)} pts
                    </span>
                  </span>
                )}
              </p>
            )}
          </div>
        ) : null}
      </div>
    </Sheet>
  )
}
