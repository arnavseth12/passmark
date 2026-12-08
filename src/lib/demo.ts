import type { AppState, Exam, Session } from '../types'
import { DEFAULT_SOURCES, getBlueprint } from './exams'
import { addDays, todayISO } from './date'

function mulberry32(seed: number): () => number {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Six weeks of plausible NCLEX-RN practice, so the app can be tried without
 * waiting a month for a real history. Deterministic: the same seed always
 * produces the same term.
 */
export function buildDemo(rng: () => number = mulberry32(20261208)): AppState {
  const blueprint = getBlueprint('nclex-rn')
  const start = addDays(todayISO(), -41)

  const exam: Exam = {
    name: 'NCLEX-RN',
    blueprintId: blueprint.id,
    examDate: addDays(todayISO(), 17),
    target: 70,
    dailyQuestions: 40,
    startDate: start,
    topics: blueprint.topics.map((t, i) => ({ id: `t${i + 1}`, name: t.name, weight: t.weight })),
  }

  // Pharmacology is the weak one; psychosocial is the one that gets avoided.
  const weak = new Set(['t6'])
  const avoided = new Set(['t4'])
  const baseAccuracy = [0.74, 0.71, 0.76, 0.7, 0.73, 0.52, 0.69, 0.72]

  const sessions: Session[] = []
  let id = 0

  for (let dayOffset = 0; dayOffset < 41; dayOffset++) {
    const date = addDays(start, dayOffset)
    if (date >= todayISO()) break

    const roll = rng()
    if (roll < 0.18) continue // a day off
    const perDay = roll > 0.72 ? 2 : 1
    const progress = dayOffset / 41

    for (let k = 0; k < perDay; k++) {
      // Pick by weight, then shove the avoided topic down so it drifts out of date.
      const candidates = exam.topics.map((t, i) => ({
        topic: t,
        i,
        w: Math.max(0.2, t.weight) * (avoided.has(t.id) ? 0.15 : 1),
      }))
      const total = candidates.reduce((sum, c) => sum + c.w, 0)
      let pick = rng() * total
      let chosen = candidates[0]
      for (const c of candidates) {
        pick -= c.w
        if (pick <= 0) {
          chosen = c
          break
        }
      }

      const questions = 10 + Math.floor(rng() * 16)
      const drift = 0.06 * progress
      const noise = (rng() - 0.5) * 0.12
      const raw = baseAccuracy[chosen.i] + drift + noise + (weak.has(chosen.topic.id) ? -0.02 : 0)
      const accuracy = Math.min(0.95, Math.max(0.3, raw))
      const correct = Math.round(questions * accuracy)
      const minutes = Math.round(questions * (1.4 + rng() * 0.5))

      sessions.push({
        id: `demo-${id++}`,
        date,
        topicId: chosen.topic.id,
        questions,
        correct,
        minutes,
        source: DEFAULT_SOURCES[Math.floor(rng() * 3)],
      })
    }
  }

  return {
    version: 1,
    onboarded: true,
    exam,
    sessions,
    sources: DEFAULT_SOURCES,
  }
}
