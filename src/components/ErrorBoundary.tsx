import { Component, type ErrorInfo, type ReactNode } from 'react'

/**
 * Last line of defence. If anything throws while rendering, the app offers a
 * way back instead of leaving a blank page with no route to recovery.
 */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Passmark crashed', error, info.componentStack)
  }

  render() {
    if (!this.state.failed) return this.props.children

    return (
      <div className="grid min-h-dvh place-items-center px-6">
        <div className="w-full max-w-[440px]">
          <p className="font-mono text-[11px] leading-4 text-ink-3">Passmark</p>
          <h1 className="mt-2 text-[26px] leading-8 tracking-[-0.015em]">Something in the saved data is broken</h1>
          <p className="mt-2 text-[13px] leading-6 text-ink-2">
            The app stopped before drawing the screen. Reloading will not help, because the same data is read
            again. Clearing it will, and your export is the only copy, so download it first if you can.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <button
              onClick={() => {
                try {
                  const raw = localStorage.getItem('passmark.v1')
                  if (!raw) return
                  const blob = new Blob([raw], { type: 'application/json' })
                  const url = URL.createObjectURL(blob)
                  const a = document.createElement('a')
                  a.href = url
                  a.download = 'passmark-recovery.json'
                  a.click()
                  URL.revokeObjectURL(url)
                } catch {
                  // Nothing to export.
                }
              }}
              className="inline-flex h-10 items-center rounded-control border border-line-2 bg-raise px-4 text-[14px] transition-colors hover:bg-sunk"
            >
              Download the raw data
            </button>
            <button
              onClick={() => {
                try {
                  localStorage.removeItem('passmark.v1')
                } catch {
                  // Nothing to clear.
                }
                window.location.reload()
              }}
              className="inline-flex h-10 items-center rounded-control bg-pen px-4 text-[14px] text-[#fdf9f2] transition-colors hover:bg-pen-deep"
            >
              Clear and start over
            </button>
          </div>
        </div>
      </div>
    )
  }
}
