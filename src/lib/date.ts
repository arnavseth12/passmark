export const DAY_MS = 86_400_000

/** Local calendar date as YYYY-MM-DD. Never uses UTC, so late evenings do not drift a day. */
export function toISO(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function todayISO(): string {
  return toISO(new Date())
}

export function parseISO(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, (m ?? 1) - 1, d ?? 1)
}

export function addDays(iso: string, n: number): string {
  const d = parseISO(iso)
  d.setDate(d.getDate() + n)
  return toISO(d)
}

/** Whole days from a to b. Negative when b is before a. */
export function daysBetween(a: string, b: string): number {
  const ms = parseISO(b).getTime() - parseISO(a).getTime()
  return Math.round(ms / DAY_MS)
}

/** 1 for a Monday through 7 for a Sunday. */
export function weekdayIndex(iso: string): number {
  return parseISO(iso).getDay() === 0 ? 7 : parseISO(iso).getDay()
}

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

/** "8 December" */
export function fmtDay(iso: string): string {
  const d = parseISO(iso)
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`
}

/** "Monday, 8 December" */
export function fmtLong(iso: string): string {
  const d = parseISO(iso)
  return `${DAYS[weekdayIndex(iso) - 1]}, ${d.getDate()} ${MONTHS[d.getMonth()]}`
}

/** "8 Dec" */
export function fmtShort(iso: string): string {
  const d = parseISO(iso)
  return `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`
}

/** "Mon" */
export function fmtWeekday(iso: string): string {
  return DAYS[weekdayIndex(iso) - 1].slice(0, 3)
}

/** "2h 40m" or "45m" */
export function fmtDuration(minutes: number): string {
  const m = Math.max(0, Math.round(minutes))
  if (m < 60) return `${m}m`
  const h = Math.floor(m / 60)
  const rest = m % 60
  return rest === 0 ? `${h}h` : `${h}h ${rest}m`
}
