import { fmtShort } from '../lib/date'

/**
 * Rolling accuracy across the last four weeks. Quiet grid, one ink line, the
 * target as a dashed pen rule.
 */
export function TrendChart({
  points,
  target,
}: {
  points: { date: string; value: number | null }[]
  target: number
}) {
  const width = 720
  const height = 168
  const padLeft = 30
  const padRight = 10
  const padTop = 12
  const padBottom = 22

  const innerW = width - padLeft - padRight
  const innerH = height - padTop - padBottom

  const values = points.map((p) => p.value).filter((v): v is number => v !== null)
  const lowest = Math.min(...values, target)
  const highest = Math.max(...values, target)
  const lo = Math.max(0, Math.floor((lowest - 8) / 10) * 10)
  const hi = Math.min(100, Math.ceil((highest + 6) / 10) * 10)
  const span = Math.max(10, hi - lo)

  const x = (i: number) => padLeft + (points.length <= 1 ? 0 : (i / (points.length - 1)) * innerW)
  const y = (v: number) => padTop + innerH - ((v - lo) / span) * innerH

  const ticks = [lo, lo + span / 2, hi]
  const targetY = y(target)

  // A path that breaks wherever a day had no practice, rather than inventing data.
  const segments: { x: number; y: number }[][] = []
  let current: { x: number; y: number }[] = []
  points.forEach((p, i) => {
    if (p.value === null) {
      if (current.length > 0) segments.push(current)
      current = []
    } else {
      current.push({ x: x(i), y: y(p.value) })
    }
  })
  if (current.length > 0) segments.push(current)

  const labelEvery = Math.max(1, Math.round(points.length / 6))
  const lastValue = [...points].reverse().find((p) => p.value !== null)

  if (values.length < 3) {
    return (
      <div className="grid h-[168px] place-items-center rounded-card border border-dashed border-line-2">
        <p className="text-[13px] text-ink-3">Three days of practice will draw this line.</p>
      </div>
    )
  }

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full" role="img" aria-label="Rolling seven-day accuracy">
      {ticks.map((t) => (
        <g key={t}>
          <line
            x1={padLeft}
            x2={width - padRight}
            y1={y(t)}
            y2={y(t)}
            stroke="var(--color-line)"
            strokeWidth={1}
          />
          <text
            x={padLeft - 8}
            y={y(t) + 3.5}
            textAnchor="end"
            className="num"
            fontSize={10}
            fill="var(--color-ink-3)"
            fontFamily="var(--font-mono)"
          >
            {Math.round(t)}
          </text>
        </g>
      ))}

      <line
        x1={padLeft}
        x2={width - padRight}
        y1={targetY}
        y2={targetY}
        stroke="var(--color-pen)"
        strokeWidth={1.25}
        strokeDasharray="4 4"
      />

      {segments.map((seg, i) => (
        <polyline
          key={i}
          points={seg.map((p) => `${p.x},${p.y}`).join(' ')}
          fill="none"
          stroke="var(--color-ink)"
          strokeWidth={1.75}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      ))}

      {lastValue && lastValue.value !== null ? (
        <circle cx={x(points.indexOf(lastValue))} cy={y(lastValue.value)} r={3.5} fill="var(--color-ink)" />
      ) : null}

      {points.map((p, i) =>
        i % labelEvery === 0 ? (
          <text
            key={p.date}
            x={x(i)}
            y={height - 6}
            textAnchor={i === 0 ? 'start' : 'middle'}
            fontSize={10}
            fill="var(--color-ink-3)"
            fontFamily="var(--font-mono)"
          >
            {fmtShort(p.date)}
          </text>
        ) : null,
      )}
    </svg>
  )
}
