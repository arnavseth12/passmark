export type Topic = {
  id: string
  name: string
  /** Share of the exam, as a percentage. Weights across topics need not sum to exactly 100. */
  weight: number
}

export type Exam = {
  name: string
  blueprintId: string
  /** ISO date the exam is sat. */
  examDate: string
  /** The score the student is aiming for, as a percentage. */
  target: number
  /** Questions a day the student can realistically sit. */
  dailyQuestions: number
  /** ISO date the plan started, used for the pace calculation. */
  startDate: string
  topics: Topic[]
}

export type Session = {
  id: string
  /** ISO date, local. */
  date: string
  topicId: string
  questions: number
  correct: number
  minutes: number
  /** Where the questions came from, e.g. UWorld, Archer, a textbook. */
  source: string
}

export type AppState = {
  version: 1
  onboarded: boolean
  exam: Exam | null
  sessions: Session[]
  sources: string[]
}

export type Blueprint = {
  id: string
  name: string
  short: string
  /** A line describing what the blueprint covers, in the student's terms. */
  note: string
  topics: { name: string; weight: number }[]
}
