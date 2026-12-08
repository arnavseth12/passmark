/**
 * The signature detail: a scanner bubble.
 * Empty is untouched, half is partly logged, filled is done, dashes are a day
 * that went by without practice.
 */
export type BubbleState = 'empty' | 'partial' | 'full' | 'missed'

export function Bubble({
  state,
  size = 12,
  accent = false,
  title,
}: {
  state: BubbleState
  size?: number
  accent?: boolean
  title?: string
}) {
  const base: React.CSSProperties = {
    display: 'inline-block',
    verticalAlign: 'middle',
    width: size,
    height: size,
    borderRadius: '9999px',
    boxSizing: 'border-box',
    flexShrink: 0,
  }

  const styles: Record<BubbleState, React.CSSProperties> = {
    empty: {
      border: '1px solid var(--color-line-2)',
      background: 'transparent',
    },
    partial: {
      border: '1px solid var(--color-ink)',
      background: 'linear-gradient(to right, var(--color-ink) 50%, transparent 50%)',
    },
    full: {
      border: '1px solid var(--color-ink)',
      background: 'var(--color-ink)',
    },
    missed: {
      border: '1px dashed var(--color-hold)',
      background: 'transparent',
      opacity: 0.75,
    },
  }

  const accentStyle: React.CSSProperties = accent
    ? { boxShadow: '0 0 0 2px var(--color-pen-wash), 0 0 0 3px var(--color-pen)' }
    : {}

  return <span aria-hidden={title ? undefined : true} title={title} style={{ ...base, ...styles[state], ...accentStyle }} />
}

/** A bubble with a text label, used in legends and rows. */
export function BubbleKey({ state, children }: { state: BubbleState; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2 text-[12px] text-ink-3">
      <Bubble state={state} size={9} />
      {children}
    </span>
  )
}
