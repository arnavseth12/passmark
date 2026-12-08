import type { Exam, Session } from '../types'
import { addDays, daysBetween, todayISO } from './date'
import { topicStats, type TopicStat } from './stats'

export type Block = {
  topicId: string
  topicName: string
  questions: number
  minutes: number
  kind: 'focus' | 'review'
}

export type DayPlan = {
  date: string
  blocks: Block[]
  questions: number
  minutes: number
}

/** Roughly 1.6 minutes a question, a common pace for a licensing bank. */
export const MINUTES_PER_QUESTION = 1.6

export function roundTo5(n: number): number {
  return Math.max(5, Math.round(n / 5) * 5)
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, n))
}

/**
 * A day's question budget. It stretches when the student is behind the pace
 * they set for themselves, and again in the last ten days.
 */
export function budgetFor(exam: Exam, stats: TopicStat[], date: string): number {
  const base = Math.max(5, exam.dailyQuestions)
  // Same definition of elapsed time as computeReadiness, so the budget and the
  // verdict never disagree about whether you are behind.
  const elapsed = Math.max(1, daysBetween(exam.startDate, date) + 1)
  const attempts = stats.reduce((sum, s) => sum + s.attempts, 0)
  const expected = base * elapsed
  const pace = expected > 0 ? attempts / expected : 1
  const stretch = clamp(1 + 0.5 * (1 - pace), 0.8, 1.45)
  const daysLeft = Math.max(1, daysBetween(date, exam.examDate))
  const finalPush = daysLeft <= 10 ? 1.1 : 1
  return Math.round(base * stretch * finalPush)
}

/** Largest-remainder split so the block counts always add back to the budget. */
function distribute(budget: number, weights: number[]): number[] {
  const total = weights.reduce((s, w) => s + w, 0)
  if (total <= 0 || budget <= 0) return weights.map(() => 0)

  const exact = weights.map((w) => (w / total) * budget)
  const out = exact.map((q) => Math.max(1, Math.floor(q)))
  let diff = budget - out.reduce((s, q) => s + q, 0)

  if (diff > 0) {
    const order = exact
      .map((q, i) => ({ i, rem: q - Math.floor(q) }))
      .sort((a, b) => b.rem - a.rem)
    let k = 0
    while (diff > 0) {
      out[order[k % order.length].i] += 1
      diff -= 1
      k += 1
    }
  } else if (diff < 0) {
    let guard = 0
    while (diff < 0 && guard < 500) {
      const idx = out.indexOf(Math.max(...out))
      if (out[idx] <= 1) break
      out[idx] -= 1
      diff += 1
      guard += 1
    }
  }
  return out
}

/**
 * The plan for one calendar day.
 *
 * Sessions dated on this day are deliberately excluded: the plan is built from
 * what you knew when you woke up, so logging a block does not reshuffle the
 * blocks you are looking at.
 */
export function planDay(exam: Exam, sessions: Session[], date: string): DayPlan {
  const prior = sessions.filter((s) => s.date < date)
  const stats = topicStats(exam.topics, prior, date)
  const budget = budgetFor(exam, stats, date)
  const daysLeft = Math.max(0, daysBetween(date, exam.examDate))

  if (stats.length === 0 || daysLeft === 0) {
    return { date, blocks: [], questions: 0, minutes: 0 }
  }

  // A topic practised yesterday steps back so the plan rotates instead of
  // returning to the same two topics for a fortnight.
  const cooled = stats.map((s) => ({
    ...s,
    need: s.need * (s.daysSince <= 1 ? 0.4 : s.daysSince <= 2 ? 0.72 : 1),
  }))

  const ranked = [...cooled].sort((a, b) => b.need - a.need)
  const focusCount = budget >= 60 ? 3 : 2
  const focus = ranked.slice(0, focusCount)

  // A review block pulls forward the topic that has gone coldest, if it is not already in focus.
  const reviewCandidate =
    daysLeft > 3 && budget >= 16
      ? [...cooled]
          .filter((s) => s.attempts > 0 && !focus.some((f) => f.topic.id === s.topic.id) && s.mastery < 0.92)
          .sort((a, b) => b.daysSince - a.daysSince)[0]
      : undefined

  const reviewQuestions = reviewCandidate ? Math.max(4, Math.round(budget * 0.28)) : 0
  const focusBudget = Math.max(1, budget - reviewQuestions)
  const focusQuestions = distribute(focusBudget, focus.map((f) => Math.max(0.01, f.need)))

  const blocks: Block[] = focus.map((f, i) => ({
    topicId: f.topic.id,
    topicName: f.topic.name,
    questions: focusQuestions[i],
    minutes: roundTo5(focusQuestions[i] * MINUTES_PER_QUESTION),
    kind: 'focus' as const,
  }))

  if (reviewCandidate && reviewQuestions > 0) {
    blocks.push({
      topicId: reviewCandidate.topic.id,
      topicName: reviewCandidate.topic.name,
      questions: reviewQuestions,
      minutes: roundTo5(reviewQuestions * MINUTES_PER_QUESTION),
      kind: 'review',
    })
  }

  const questions = blocks.reduce((sum, b) => sum + b.questions, 0)
  return {
    date,
    blocks,
    questions,
    minutes: blocks.reduce((sum, b) => sum + b.minutes, 0),
  }
}

/**
 * The run-up. Days after today are simulated: each projected day is completed at
 * the student's current mastery, which is why the topics rotate as the exam nears.
 */
export function projectRun(exam: Exam, sessions: Session[], days: number, from: string = todayISO()): DayPlan[] {
  const sim: Session[] = [...sessions]
  const out: DayPlan[] = []
  const limit = Math.min(days, Math.max(0, daysBetween(from, exam.examDate)))

  for (let i = 0; i < limit; i++) {
    const date = addDays(from, i)
    const plan = planDay(exam, sim, date)
    out.push(plan)

    // Today's blocks count too: tomorrow's plan should see the work you are
    // about to do, otherwise the projection quietly ignores a whole day.
    const stats = topicStats(exam.topics, sim.filter((s) => s.date < date), date)
    for (const block of plan.blocks) {
      const stat = stats.find((s) => s.topic.id === block.topicId)
      const accuracy = stat ? stat.mastery : 0.6
      sim.push({
        id: `sim-${i}-${block.topicId}`,
        date,
        topicId: block.topicId,
        questions: block.questions,
        correct: Math.round(block.questions * accuracy),
        minutes: block.minutes,
        source: 'projected',
      })
    }
  }

  return out
}
