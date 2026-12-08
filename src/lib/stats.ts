import type { Exam, Session, Topic } from '../types'
import { addDays, daysBetween, todayISO } from './date'

/** Accuracy a topic is assumed to sit at before you have any data on it. */
export const PRIOR = 0.62
/** Pseudo-attempts behind that prior, so one lucky 10-question set does not read as mastery. */
export const SHRINK = 8
/** Attempts that count a topic as covered. */
export const COVERED_AT = 45
/** Mastery a topic could realistically reach, used for the leverage estimates. */
export const CEILING = 0.85

export type TopicStat = {
  topic: Topic
  attempts: number
  correct: number
  accuracy: number
  /** Accuracy shrunk toward the prior, which is what the plan and the score use. */
  mastery: number
  lastDate: string | null
  daysSince: number
  weightShare: number
  need: number
  covered: boolean
}

export function topicStats(topics: Topic[], sessions: Session[], asOf: string = todayISO()): TopicStat[] {
  const totalWeight = topics.reduce((sum, t) => sum + Math.max(0, t.weight), 0) || 1

  return topics.map((topic) => {
    const rows = sessions.filter((s) => s.topicId === topic.id && s.date <= asOf)
    const attempts = rows.reduce((sum, r) => sum + r.questions, 0)
    const correct = rows.reduce((sum, r) => sum + r.correct, 0)
    const accuracy = attempts > 0 ? correct / attempts : 0
    const mastery = (correct + PRIOR * SHRINK) / (attempts + SHRINK)
    const lastDate = rows.length > 0 ? rows.map((r) => r.date).sort()[rows.length - 1] : null
    const daysSince = lastDate ? Math.max(0, daysBetween(lastDate, asOf)) : 999
    const weightShare = Math.max(0, topic.weight) / totalWeight
    // A topic untouched for a fortnight asks for more of the day than one practised yesterday.
    const staleness = Math.min(1, Math.max(0, (daysSince - 4) / 10))
    const need = weightShare * (1 - mastery) * (1 + 0.55 * staleness)

    return {
      topic,
      attempts,
      correct,
      accuracy,
      mastery,
      lastDate,
      daysSince,
      weightShare,
      need,
      covered: attempts >= COVERED_AT,
    }
  })
}

export type ExamPhase = 'before' | 'today' | 'after'

/**
 * Where the run sits relative to the exam. A date that has passed is not the
 * same as exam day, and clamping both to zero hides that.
 */
export function examPhase(exam: Exam, asOf: string = todayISO()): ExamPhase {
  const d = daysBetween(asOf, exam.examDate)
  return d > 0 ? 'before' : d === 0 ? 'today' : 'after'
}

/** Whole days to the exam, floored at zero. Branch on `examPhase`, not this. */
export function daysToExam(exam: Exam, asOf: string = todayISO()): number {
  return Math.max(0, daysBetween(asOf, exam.examDate))
}

export type RunWindow = {
  phase: ExamPhase
  /** Days in the run, start to exam. */
  total: number
  /** Days of the run that have gone by, floored at zero and capped at total. */
  elapsed: number
  /** Nothing dated after this belongs to the run. */
  cutoff: string
}

/**
 * The run, start to exam, as one window. Screens read this instead of each
 * re-deriving the clamp, which is how a finished run ended up counting
 * practice that happened after the exam.
 */
export function runWindow(exam: Exam, asOf: string = todayISO()): RunWindow {
  const total = Math.max(1, daysBetween(exam.startDate, exam.examDate))
  const cutoff = asOf < exam.examDate ? asOf : exam.examDate
  return {
    phase: examPhase(exam, asOf),
    total,
    elapsed: Math.min(total, Math.max(0, daysBetween(exam.startDate, cutoff))),
    cutoff,
  }
}

export type Verdict = 'ahead' | 'on-track' | 'borderline' | 'behind' | 'unknown'

export type Readiness = {
  /** Projected percentage correct, 0-100. */
  projected: number
  /** Plus or minus, in percentage points. */
  band: number
  target: number
  attempts: number
  coverage: number
  verdict: Verdict
  daysLeft: number
}

export function computeReadiness(exam: Exam, stats: TopicStat[], asOf: string = todayISO()): Readiness {
  const totalWeight = stats.reduce((sum, s) => sum + s.weightShare, 0)
  const weightSum = totalWeight || 1
  const projected = stats.reduce((sum, s) => sum + s.weightShare * s.mastery, 0) / weightSum
  const attempts = stats.reduce((sum, s) => sum + s.attempts, 0)
  const coverage = stats.reduce((sum, s) => sum + (s.covered ? s.weightShare : 0), 0) / weightSum

  const band = attempts < 75 ? 9 : attempts < 250 ? 5 : 3

  const daysLeft = Math.max(0, daysBetween(asOf, exam.examDate))
  const projectedPct = projected * 100
  const targetPct = exam.target

  // With no weight anywhere there is nothing to project, however many questions
  // were logged, so the screen shows a dash rather than a confident zero.
  let verdict: Verdict = 'unknown'
  if (attempts === 0 || totalWeight === 0) verdict = 'unknown'
  else if (projectedPct - band >= targetPct) verdict = 'ahead'
  else if (projectedPct >= targetPct) verdict = 'on-track'
  else if (projectedPct + band >= targetPct) verdict = 'borderline'
  else verdict = 'behind'

  return {
    projected: projectedPct,
    band,
    target: targetPct,
    attempts,
    coverage,
    verdict,
    daysLeft,
  }
}

export function verdictLabel(verdict: Verdict): string {
  switch (verdict) {
    case 'ahead':
      return 'Comfortably ahead'
    case 'on-track':
      return 'On track'
    case 'borderline':
      return 'Borderline'
    case 'behind':
      return 'Behind'
    default:
      return 'Not enough data'
  }
}

export type Leverage = {
  topicId: string
  name: string
  gain: number
  mastery: number
}

/** The topics where practice buys the most projected score, in percentage points. */
export function leverage(stats: TopicStat[], limit = 3): Leverage[] {
  const weightSum = stats.reduce((sum, s) => sum + s.weightShare, 0) || 1
  return stats
    .map((s) => ({
      topicId: s.topic.id,
      name: s.topic.name,
      mastery: s.mastery,
      gain: (s.weightShare * Math.max(0, CEILING - s.mastery) * 100) / weightSum,
    }))
    .filter((l) => l.gain >= 0.15)
    .sort((a, b) => b.gain - a.gain)
    .slice(0, limit)
}

/** Rolling 7-day accuracy, one point per day, null where there was no practice. */
export function accuracyTrend(
  sessions: Session[],
  days: number,
  asOf: string = todayISO(),
): { date: string; value: number | null }[] {
  const points: { date: string; value: number | null }[] = []
  for (let i = days - 1; i >= 0; i--) {
    const date = addDays(asOf, -i)
    const window = sessions.filter((s) => {
      const d = daysBetween(s.date, date)
      return d >= 0 && d < 7
    })
    const attempts = window.reduce((sum, s) => sum + s.questions, 0)
    const correct = window.reduce((sum, s) => sum + s.correct, 0)
    points.push({ date, value: attempts >= 5 ? (correct / attempts) * 100 : null })
  }
  return points
}
