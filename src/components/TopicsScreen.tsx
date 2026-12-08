import { useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, Plus } from 'lucide-react'
import { useApp } from '../lib/store'
import { COVERED_AT, type TopicStat } from '../lib/stats'
import { fmtShort } from '../lib/date'
import { Button, Card, Eyebrow } from './ui'
import { Bubble } from './Bubble'

type SortKey = 'name' | 'weight' | 'attempts' | 'accuracy' | 'mastery'

function sortValue(s: TopicStat, key: SortKey): number | string {
  switch (key) {
    case 'name':
      return s.topic.name.toLowerCase()
    case 'weight':
      return s.topic.weight
    case 'attempts':
      return s.attempts
    case 'accuracy':
      return s.attempts > 0 ? s.accuracy : -1
    case 'mastery':
      return s.mastery
  }
}

export function TopicsScreen({ onLog }: { onLog: (topicId?: string) => void }) {
  const { exam, stats, actions } = useApp()
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'weight', dir: -1 })
  const [editing, setEditing] = useState(false)
  const [newName, setNewName] = useState('')

  const sorted = useMemo(() => {
    const rows = [...stats]
    rows.sort((a, b) => {
      const av = sortValue(a, sort.key)
      const bv = sortValue(b, sort.key)
      if (typeof av === 'string' || typeof bv === 'string') {
        return String(av).localeCompare(String(bv)) * sort.dir
      }
      return (av - bv) * sort.dir
    })
    return rows
  }, [stats, sort])

  if (!exam) return null

  const toggle = (key: SortKey) =>
    setSort((prev) => (prev.key === key ? { key, dir: prev.dir === 1 ? -1 : 1 } : { key, dir: -1 }))

  const Header = ({ label, k, className = '' }: { label: string; k: SortKey; className?: string }) => (
    <th className={`px-3 py-2 text-left font-normal ${className}`}>
      <button
        onClick={() => toggle(k)}
        className="inline-flex items-center gap-1 text-[12px] text-ink-3 transition-colors hover:text-ink"
      >
        {label}
        {sort.key === k ? (
          sort.dir === 1 ? (
            <ArrowUp size={11} strokeWidth={1.5} />
          ) : (
            <ArrowDown size={11} strokeWidth={1.5} />
          )
        ) : null}
      </button>
    </th>
  )

  const setWeight = (id: string, weight: number) =>
    actions.setTopics(exam.topics.map((t) => (t.id === id ? { ...t, weight } : t)))

  const addTopic = () => {
    const name = newName.trim()
    if (!name) return
    actions.setTopics([
      ...exam.topics,
      { id: `custom-${Date.now()}`, name, weight: 10 },
    ])
    setNewName('')
  }

  const totalWeight = exam.topics.reduce((sum, t) => sum + t.weight, 0)

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Eyebrow>Topics</Eyebrow>
          <h1 className="mt-1.5 text-[28px] leading-9 tracking-[-0.015em]">Where the points are</h1>
          <p className="mt-1 max-w-[560px] text-[14px] leading-6 text-ink-2">
            Weights come from the blueprint. Mastery is your accuracy, pulled toward 62% until you have
            enough attempts to trust it.
          </p>
        </div>
        <Button size="sm" variant={editing ? 'primary' : 'secondary'} onClick={() => setEditing(!editing)}>
          {editing ? 'Done editing' : 'Edit weights'}
        </Button>
      </header>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead className="border-b border-line bg-sunk/40">
              <tr>
                <Header label="Topic" k="name" />
                <Header label="Weight" k="weight" className="w-[92px] text-right" />
                <Header label="Attempts" k="attempts" className="hidden w-[96px] text-right sm:table-cell" />
                <Header label="Accuracy" k="accuracy" className="w-[96px] text-right" />
                <Header label="Mastery" k="mastery" className="w-[132px]" />
                <th className="hidden w-[88px] px-3 py-2 text-right text-[12px] font-normal text-ink-3 md:table-cell">
                  Last
                </th>
                <th className="w-[52px] px-3 py-2">
                  <span className="sr-only">Log</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((s) => {
                const weak = s.mastery < 0.65
                return (
                  <tr key={s.topic.id} className="group border-b border-line last:border-0 hover:bg-sunk/40">
                    <td className="px-3 py-0">
                      <div className="flex h-11 items-center gap-2.5">
                        <Bubble state={s.covered ? 'full' : s.attempts > 0 ? 'partial' : 'empty'} size={9} />
                        <span className="truncate text-[13.5px]">{s.topic.name}</span>
                        {weak && s.attempts > 0 ? (
                          <span className="hidden font-mono text-[10px] text-pen sm:inline">needs work</span>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-3 py-0 text-right">
                      {editing ? (
                        <input
                          type="number"
                          value={s.topic.weight}
                          onChange={(e) => setWeight(s.topic.id, Number(e.target.value) || 0)}
                          className="num h-7 w-14 rounded-[6px] border border-line-2 bg-raise px-1.5 text-right text-[12px] outline-none focus:border-ink"
                          aria-label={`Weight for ${s.topic.name}`}
                        />
                      ) : (
                        <span className="num font-mono text-[12px] text-ink-2">{s.topic.weight}%</span>
                      )}
                    </td>
                    <td className="num hidden px-3 py-0 text-right font-mono text-[12px] text-ink-2 sm:table-cell">
                      {s.attempts}
                    </td>
                    <td className="num px-3 py-0 text-right font-mono text-[12px]">
                      {s.attempts > 0 ? (
                        <span className={weak ? 'text-pen' : 'text-ink'}>{Math.round(s.accuracy * 100)}%</span>
                      ) : (
                        <span className="text-ink-3">—</span>
                      )}
                    </td>
                    <td className="px-3 py-0">
                      <div className="flex items-center gap-2">
                        <div className="h-1 w-[52px] overflow-hidden rounded-full bg-sunk">
                          <div
                            className="h-full rounded-full bg-ink"
                            style={{ width: `${Math.round(s.mastery * 100)}%` }}
                          />
                        </div>
                        <span className="num font-mono text-[11px] text-ink-2">{Math.round(s.mastery * 100)}</span>
                      </div>
                    </td>
                    <td className="num hidden px-3 py-0 text-right font-mono text-[11px] text-ink-3 md:table-cell">
                      {s.lastDate ? fmtShort(s.lastDate) : 'never'}
                    </td>
                    <td className="px-3 py-0 text-right">
                      <button
                        onClick={() => onLog(s.topic.id)}
                        aria-label={`Log practice for ${s.topic.name}`}
                        className="grid h-7 w-7 place-items-center rounded-control text-ink-3 transition-opacity hover:bg-raise hover:text-ink focus-visible:opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100"
                      >
                        <Plus size={14} strokeWidth={1.5} />
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {editing ? (
          <div className="flex items-center gap-2 border-t border-line bg-sunk/40 px-3 py-2.5">
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') addTopic()
              }}
              placeholder="Add a topic"
              className="h-8 w-full max-w-[240px] rounded-control border border-line-2 bg-raise px-2.5 text-[13px] outline-none focus:border-ink"
            />
            <Button size="sm" variant="ghost" onClick={addTopic}>
              <Plus size={14} strokeWidth={1.5} />
              Add
            </Button>
            <span className="num ml-auto font-mono text-[11px] text-ink-3">Total weight {totalWeight}%</span>
          </div>
        ) : null}
      </Card>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 px-1">
        <span className="inline-flex items-center gap-2 text-[12px] text-ink-3">
          <Bubble state="full" size={9} />
          {COVERED_AT}+ attempts
        </span>
        <span className="inline-flex items-center gap-2 text-[12px] text-ink-3">
          <Bubble state="partial" size={9} />
          Started
        </span>
        <span className="inline-flex items-center gap-2 text-[12px] text-ink-3">
          <Bubble state="empty" size={9} />
          Untouched
        </span>
        <span className="ml-auto text-[12px] text-ink-3">
          {exam.topics.length} topics · {stats.filter((s) => s.covered).length} covered
        </span>
      </div>

      {exam.topics.length === 0 ? (
        <p className="px-1 text-[13px] text-ink-3">No topics yet. Add one to start planning around it.</p>
      ) : null}
    </div>
  )
}
