import {
  useEffect,
  useId,
  useRef,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
} from 'react'
import { Minus, Plus, X } from 'lucide-react'
import { Bubble } from './Bubble'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost'
  size?: 'sm' | 'md'
}

export function Button({ variant = 'secondary', size = 'md', className = '', ...rest }: ButtonProps) {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-control font-medium whitespace-nowrap transition-colors duration-[120ms] disabled:opacity-40 disabled:pointer-events-none'
  const variants = {
    primary: 'bg-pen text-[#fdf9f2] hover:bg-pen-deep',
    secondary: 'bg-raise border border-line-2 text-ink hover:bg-sunk hover:border-ink-3',
    ghost: 'text-ink-2 hover:bg-sunk hover:text-ink',
  }
  const sizes = {
    sm: 'h-8 px-3 text-[13px]',
    md: 'h-10 px-4 text-[14px]',
  }
  return <button className={`${base} ${variants[variant]} ${sizes[size]} ${className}`} {...rest} />
}

export function Eyebrow({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <p className={`font-mono text-[11px] leading-4 text-ink-3 ${className}`}>{children}</p>
}

export function Card({
  children,
  className = '',
  as: Tag = 'div',
}: {
  children: ReactNode
  className?: string
  as?: 'div' | 'section' | 'article'
}) {
  return <Tag className={`card ${className}`}>{children}</Tag>
}

export function Field({
  label,
  hint,
  className = '',
  ...rest
}: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }) {
  const id = useId()
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-[13px] text-ink-2">
        {label}
      </label>
      <input id={id} className="field num" {...rest} />
      {hint ? <p className="mt-1.5 text-[12px] leading-4 text-ink-3">{hint}</p> : null}
    </div>
  )
}

export function Stepper({
  label,
  value,
  onChange,
  min = 0,
  max = 500,
  step = 1,
}: {
  label: string
  value: number
  onChange: (n: number) => void
  min?: number
  max?: number
  step?: number
}) {
  const clamp = (n: number) => Math.min(max, Math.max(min, n))
  return (
    <div>
      <span className="mb-1.5 block text-[13px] text-ink-2">{label}</span>
      <div className="flex h-10 items-center rounded-control border border-line-2 bg-raise">
        <button
          type="button"
          aria-label={`Decrease ${label.toLowerCase()}`}
          onClick={() => onChange(clamp(value - step))}
          className="grid h-10 w-10 place-items-center rounded-l-control text-ink-2 transition-colors hover:bg-sunk hover:text-ink"
        >
          <Minus size={15} strokeWidth={1.5} />
        </button>
        <input
          type="number"
          value={value}
          aria-label={label}
          onChange={(e) => onChange(clamp(Number(e.target.value) || 0))}
          className="num h-10 w-full min-w-0 border-x border-line bg-transparent text-center text-[15px] outline-none"
        />
        <button
          type="button"
          aria-label={`Increase ${label.toLowerCase()}`}
          onClick={() => onChange(clamp(value + step))}
          className="grid h-10 w-10 place-items-center rounded-r-control text-ink-2 transition-colors hover:bg-sunk hover:text-ink"
        >
          <Plus size={15} strokeWidth={1.5} />
        </button>
      </div>
    </div>
  )
}

export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: string; note?: string }[]
  value: T
  onChange: (v: T) => void
  label: string
}) {
  return (
    <div role="group" aria-label={label} className="flex gap-1 rounded-control bg-sunk p-1">
      {options.map((o) => {
        const active = o.value === value
        return (
          <button
            key={String(o.value)}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(o.value)}
            className={`flex-1 rounded-[6px] px-2 py-1.5 text-[13px] transition-colors duration-[120ms] ${
              active
                ? 'bg-raise text-ink shadow-[0_1px_0_rgba(27,26,23,0.06)] ring-1 ring-line-2'
                : 'text-ink-2 hover:text-ink'
            }`}
          >
            <span className="block leading-4">{o.label}</span>
            {o.note ? <span className="num block text-[11px] leading-4 text-ink-3">{o.note}</span> : null}
          </button>
        )
      })}
    </div>
  )
}

export function Sheet({
  open,
  onClose,
  title,
  description,
  children,
  footer,
}: {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  children: ReactNode
  footer?: ReactNode
}) {
  const panel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    panel.current?.focus()
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50">
      <button
        aria-label="Close"
        onClick={onClose}
        className="absolute inset-0 h-full w-full cursor-default bg-ink/25"
      />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className="absolute inset-x-0 bottom-0 flex max-h-[92dvh] flex-col rounded-t-panel border border-line bg-paper outline-none sm:inset-y-0 sm:left-auto sm:right-0 sm:max-h-none sm:w-[480px] sm:rounded-none sm:rounded-l-panel"
        style={{ animation: 'rise 220ms var(--ease-out) both' }}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-5">
          <div>
            <h2 className="text-[17px] leading-6">{title}</h2>
            {description ? <p className="mt-1 text-[13px] leading-5 text-ink-2">{description}</p> : null}
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="-mr-1 grid h-8 w-8 shrink-0 place-items-center rounded-control text-ink-3 transition-colors hover:bg-sunk hover:text-ink"
          >
            <X size={17} strokeWidth={1.5} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {footer ? <div className="border-t border-line px-6 py-4">{footer}</div> : null}
      </div>
    </div>
  )
}

export function Divider({ className = '' }: { className?: string }) {
  return <div className={`h-px w-full bg-line ${className}`} />
}

/** A selectable pill used for topics and sources. */
export function Chip({
  selected,
  onClick,
  children,
}: {
  selected: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`inline-flex h-8 items-center gap-2 rounded-control border px-2.5 text-[12.5px] transition-colors duration-[120ms] ${
        selected
          ? 'border-ink bg-sunk text-ink'
          : 'border-line-2 bg-raise text-ink-2 hover:border-ink-3 hover:text-ink'
      }`}
    >
      {children}
    </button>
  )
}

/** The one choice row used by onboarding, for exams and for daily capacity. */
export function OptionCard({
  selected,
  onClick,
  title,
  note,
  meta,
  group,
}: {
  selected: boolean
  onClick: () => void
  title: string
  note: string
  meta: string
  group: string
}) {
  return (
    <button
      role="radio"
      aria-checked={selected}
      aria-label={`${title}. ${note}`}
      onClick={onClick}
      className={`flex w-full items-start gap-3 rounded-card border px-4 py-3 text-left transition-colors duration-[120ms] ${
        selected ? 'border-ink bg-raise' : 'border-line bg-raise/60 hover:border-line-2 hover:bg-raise'
      }`}
      data-group={group}
    >
      <span className="mt-1">
        <Bubble state={selected ? 'full' : 'empty'} size={11} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-3">
          <span className="text-[14px] font-medium">{title}</span>
          <span className="num shrink-0 font-mono text-[10.5px] text-ink-3">{meta}</span>
        </span>
        <span className="mt-0.5 block text-[12.5px] leading-5 text-ink-2">{note}</span>
      </span>
    </button>
  )
}
