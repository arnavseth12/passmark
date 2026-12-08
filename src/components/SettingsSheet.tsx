import { useRef, useState } from 'react'
import { Download, FlaskConical, RotateCcw, Upload } from 'lucide-react'
import { useApp } from '../lib/store'
import { Button, Divider, Field, Sheet } from './ui'

export function SettingsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { exam, state, actions } = useApp()
  const fileRef = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState<string | null>(null)

  if (!exam) return null

  const exportFile = () => {
    const blob = new Blob([actions.exportJSON()], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `passmark-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    setMessage('Exported.')
  }

  const importFile = async (file: File) => {
    const text = await file.text()
    if (!actions.canImport(text)) {
      setMessage('That file is not a Passmark export.')
      return
    }
    // An import replaces the whole state, so ask before doing it.
    if (!window.confirm('Importing replaces everything saved on this device. Continue?')) {
      setMessage('Import cancelled.')
      return
    }
    setMessage(actions.importJSON(text) ? 'Imported.' : 'That file is not a Passmark export.')
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Settings"
      description="Everything here is stored in this browser, on this device."
      footer={
        <div className="flex items-center justify-between">
          <p className="font-mono text-[11px] text-ink-3">{message ?? 'Passmark 0.1'}</p>
          <Button variant="secondary" onClick={onClose}>
            Done
          </Button>
        </div>
      }
    >
      <div className="space-y-6">
        <section className="space-y-3">
          <h3 className="text-[13px] font-medium text-ink-2">Exam</h3>
          <Field
            label="Name"
            value={exam.name}
            onChange={(e) => actions.updateExam({ name: e.target.value })}
            maxLength={48}
          />
          <Field
            label="Exam date"
            type="date"
            value={exam.examDate}
            onChange={(e) => e.target.value && actions.updateExam({ examDate: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-3">
            <Field
              label="Target score (%)"
              type="number"
              min={50}
              max={95}
              value={exam.target}
              onChange={(e) =>
                actions.updateExam({ target: Math.min(95, Math.max(50, Number(e.target.value) || 70)) })
              }
            />
            <Field
              label="Questions a day"
              type="number"
              min={5}
              max={200}
              value={exam.dailyQuestions}
              onChange={(e) =>
                actions.updateExam({
                  dailyQuestions: Math.min(200, Math.max(5, Number(e.target.value) || 25)),
                })
              }
            />
          </div>
        </section>

        <Divider />

        <section className="space-y-3">
          <h3 className="text-[13px] font-medium text-ink-2">Your data</h3>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={exportFile}>
              <Download size={14} strokeWidth={1.5} />
              Export JSON
            </Button>
            <Button variant="secondary" size="sm" onClick={() => fileRef.current?.click()}>
              <Upload size={14} strokeWidth={1.5} />
              Import
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) void importFile(file)
                e.target.value = ''
              }}
            />
          </div>
          <p className="text-[12px] leading-5 text-ink-3">
            {state.sessions.length} sessions saved. Export before clearing your browser data.
          </p>
        </section>

        <Divider />

        <section className="space-y-3">
          <h3 className="text-[13px] font-medium text-ink-2">Testing</h3>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                actions.loadDemo()
                onClose()
              }}
            >
              <FlaskConical size={14} strokeWidth={1.5} />
              Load demo term
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                if (window.confirm('Delete every session and start over?')) {
                  actions.clearSessions()
                  setMessage('Sessions cleared.')
                }
              }}
            >
              <RotateCcw size={14} strokeWidth={1.5} />
              Clear sessions
            </Button>
          </div>
          <p className="text-[12px] leading-5 text-ink-3">
            The demo term is six weeks of NCLEX-RN practice so you can see the plan with real volume behind
            it. It replaces what is here now.
          </p>
        </section>

        <Divider />

        <section>
          <button
            onClick={() => {
              if (window.confirm('Reset Passmark and go back to the first screen?')) {
                actions.reset()
                onClose()
              }
            }}
            className="text-[12.5px] text-pen transition-opacity hover:opacity-80"
          >
            Reset everything
          </button>
        </section>
      </div>
    </Sheet>
  )
}
