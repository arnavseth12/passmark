import type { Readiness } from '../lib/stats'
import { verdictLabel } from '../lib/stats'

/**
 * The one place the app gets loud: your projected score against the number you
 * need, with the uncertainty drawn honestly as a band.
 */
export function ScoreRuler({ readiness }: { readiness: Readiness }) {
  const { projected, band, target, verdict } = readiness
  const known = verdict !== 'unknown'

  const clamped = (n: number) => Math.min(100, Math.max(0, n))
  const left = clamped(projected - band)
  const right = clamped(projected + band)

  const tone =
    verdict === 'ahead' || verdict === 'on-track' ? 'text-pass' : verdict === 'borderline' ? 'text-hold' : 'text-pen'

  return (
    <section className="card p-6">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="font-mono text-[11px] leading-4 text-ink-3">Projected score</p>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="num font-display text-[68px] leading-[0.85] tracking-[-0.02em]">
              {known ? Math.round(projected) : '—'}
            </span>
            <span className="num font-display text-[28px] leading-none text-ink-3">%</span>
          </div>
          <p className={`mt-3 text-[14px] font-medium ${known ? tone : 'text-ink-3'}`}>
            {verdictLabel(verdict)}
            {known ? (
              <span className="num font-normal text-ink-2">
                {' '}
                · {Math.round(projected - band)}–{Math.round(projected + band)}% against a target of {target}%
              </span>
            ) : (
              <span className="font-normal text-ink-2"> · log a session to get a number</span>
            )}
          </p>
        </div>
        <div className="text-right">
          <p className="font-mono text-[11px] leading-4 text-ink-3">Days left</p>
          <p className="num text-[24px] leading-7">{readiness.daysLeft}</p>
        </div>
      </div>

      <div className="mt-8">
        <div className="relative h-2 w-full rounded-full bg-sunk">
          {known ? (
            <>
              <div
                className="absolute inset-y-0 left-0 rounded-full bg-ink"
                style={{ width: `${clamped(projected)}%` }}
              />
              <div
                className="absolute inset-y-0 rounded-full bg-pen/20"
                style={{ left: `${left}%`, width: `${Math.max(1, right - left)}%` }}
                title={`Range ${Math.round(left)}–${Math.round(right)}%`}
              />
            </>
          ) : null}
          <div
            className="absolute -top-2 h-6 w-[2px] bg-pen"
            style={{ left: `calc(${clamped(target)}% - 1px)` }}
            aria-hidden="true"
          />
        </div>

        <div className="relative mt-2 h-4">
          {[0, 25, 50, 75, 100].map((t) => (
            <span
              key={t}
              className="num absolute -translate-x-1/2 font-mono text-[10px] text-ink-3 first:translate-x-0 last:-translate-x-full"
              style={{ left: `${t}%` }}
            >
              {t}
            </span>
          ))}
          <span
            className="absolute -translate-x-1/2 font-mono text-[10px] font-medium text-pen"
            style={{ left: `${clamped(target)}%` }}
          >
            {target}
          </span>
        </div>
      </div>
    </section>
  )
}
