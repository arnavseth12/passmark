import { useMemo, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { useApp } from '../lib/store'
import { fmtDuration, fmtShort, fmtWeekday } from '../lib/date'
import { Button, Card, Eyebrow } from './ui'

export function HistoryScreen({ onLog }: { onLog: (topicId?: string) => void }) {
  const { exam, sessions, actions } = useApp()
  const [topicFilter, setTopicFilter] = useState<string>('all')

  const filtered = useMemo(() => {
    const rows = topicFilter === 'all' ? sessions : sessions.filter((s) => s.topicId === topicFilter)
    return [...rows].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
  }, [sessions, topicFilter])

  const totalQuestions = filtered.reduce((sum, s) => sum + s.questions, 0)
  const totalCorrect = filtered.reduce((sum, s) => sum + s.correct, 0)
  const totalMinutes = filtered.reduce((sum, s) => sum + s.minutes, 0)
  const days = new Set(filtered.map((s) => s.date)).size

  if (!exam) return null
  const topicName = (id: string) => exam.topics.find((t) => t.id === id)?.name ?? 'Removed topic'

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Eyebrow>History</Eyebrow>
          <h1 className="mt-1.5 text-[28px] leading-9 tracking-[-0.015em]">Everything you have logged</h1>
          <p className="mt-1 text-[14px] leading-6 text-ink-2">
            {filtered.length} sessions across {days} {days === 1 ? 'day' : 'days'}.
          </p>
        </div>
        <Button variant="secondary" onClick={() => onLog()}>
          <Plus size={15} strokeWidth={1.5} />
          Log a session
        </Button>
      </header>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: 'Questions', value: String(totalQuestions) },
          {
            label: 'Accuracy',
            value: totalQuestions > 0 ? `${Math.round((totalCorrect / totalQuestions) * 100)}%` : '—',
          },
          { label: 'Time', value: fmtDuration(totalMinutes) },
          { label: 'Per session', value: filtered.length ? String(Math.round(totalQuestions / filtered.length)) : '—' },
        ].map((stat) => (
          <Card key={stat.label} className="px-4 py-3">
            <p className="font-mono text-[11px] leading-4 text-ink-3">{stat.label}</p>
            <p className="num mt-1 text-[20px] leading-6">{stat.value}</p>
          </Card>
        ))}
      </div>

      <Card className="overflow-hidden">
        <div className="flex items-center justify-between gap-4 border-b border-line px-4 py-3">
          <p className="text-[14px] font-medium">Sessions</p>
          <label className="flex items-center gap-2 text-[12px] text-ink-3">
            <span className="sr-only sm:not-sr-only">Topic</span>
            <select
              value={topicFilter}
              onChange={(e) => setTopicFilter(e.target.value)}
              className="h-8 rounded-control border border-line-2 bg-raise px-2 text-[12.5px] text-ink outline-none focus:border-ink"
            >
              <option value="all">All topics</option>
              {exam.topics.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead className="border-b border-line bg-sunk/40">
              <tr className="text-[12px] text-ink-3">
                <th className="px-4 py-2 text-left font-normal">Date</th>
                <th className="px-3 py-2 text-left font-normal">Topic</th>
                <th className="hidden px-3 py-2 text-left font-normal sm:table-cell">Source</th>
                <th className="px-3 py-2 text-right font-normal">Questions</th>
                <th className="px-3 py-2 text-right font-normal">Correct</th>
                <th className="hidden px-3 py-2 text-right font-normal md:table-cell">Time</th>
                <th className="w-10 px-3 py-2">
                  <span className="sr-only">Delete</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-[13px] text-ink-3">
                    No sessions match this filter.
                  </td>
                </tr>
              ) : (
                filtered.map((s) => {
                  const accuracy = s.questions > 0 ? s.correct / s.questions : 0
                  return (
                    <tr key={s.id} className="group border-b border-line last:border-0 hover:bg-sunk/40">
                      <td className="num whitespace-nowrap px-4 py-0 font-mono text-[11.5px] text-ink-2">
                        <span className="flex h-10 items-center gap-1.5">
                          <span className="text-ink-3">{fmtWeekday(s.date)}</span>
                          {fmtShort(s.date)}
                        </span>
                      </td>
                      <td className="max-w-[220px] truncate px-3 py-0 text-[13px]">{topicName(s.topicId)}</td>
                      <td className="hidden px-3 py-0 text-[12.5px] text-ink-2 sm:table-cell">{s.source}</td>
                      <td className="num px-3 py-0 text-right font-mono text-[12px]">{s.questions}</td>
                      <td className="num px-3 py-0 text-right font-mono text-[12px]">
                        <span className={accuracy < 0.65 ? 'text-pen' : 'text-ink'}>
                          {s.correct}/{s.questions}
                        </span>
                      </td>
                      <td className="num hidden px-3 py-0 text-right font-mono text-[11.5px] text-ink-3 md:table-cell">
                        {s.minutes} min
                      </td>
                      <td className="px-3 py-0 text-right">
                        <button
                          onClick={() => actions.deleteSession(s.id)}
                          aria-label={`Delete session on ${fmtShort(s.date)}`}
                          className="grid h-7 w-7 place-items-center rounded-control text-ink-3 transition-opacity hover:bg-paper hover:text-pen focus-visible:opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100"
                        >
                          <Trash2 size={14} strokeWidth={1.5} />
                        </button>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
