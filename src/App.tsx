import { useState } from 'react'
import { useApp } from './lib/store'
import { ErrorBoundary } from './components/ErrorBoundary'
import { HistoryScreen } from './components/HistoryScreen'
import { LogSheet } from './components/LogSheet'
import { Onboarding } from './components/Onboarding'
import { PlanScreen } from './components/PlanScreen'
import { ReadinessScreen } from './components/ReadinessScreen'
import { SettingsSheet } from './components/SettingsSheet'
import { MobileHeader, MobileTabs, Sidebar, type Route } from './components/Sidebar'
import { Today } from './components/Today'
import { TopicsScreen } from './components/TopicsScreen'

export default function App() {
  return (
    <ErrorBoundary>
      <Shell />
    </ErrorBoundary>
  )
}

function Shell() {
  const { state } = useApp()
  const [route, setRoute] = useState<Route>('today')
  const [logOpen, setLogOpen] = useState(false)
  const [logTopic, setLogTopic] = useState<string | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)

  if (!state.onboarded || !state.exam) {
    return <Onboarding />
  }

  const openLog = (topicId?: string) => {
    setLogTopic(topicId ?? null)
    setLogOpen(true)
  }

  const go = (next: Route) => {
    setRoute(next)
    window.scrollTo({ top: 0 })
  }

  return (
    <div className="min-h-dvh">
      <Sidebar
        route={route}
        onRoute={go}
        onLog={() => openLog()}
        onSettings={() => setSettingsOpen(true)}
      />
      <MobileHeader onLog={() => openLog()} />

      <main className="md:pl-[248px]">
        <div className="mx-auto w-full max-w-[1000px] px-4 pb-28 pt-6 sm:px-8 md:pb-16 md:pt-10">
          {route === 'today' ? (
            <Today onLog={openLog} onRoute={go} onOpenSession={() => go('history')} />
          ) : null}
          {route === 'plan' ? <PlanScreen onLog={openLog} /> : null}
          {route === 'topics' ? <TopicsScreen onLog={openLog} /> : null}
          {route === 'score' ? <ReadinessScreen onLog={openLog} /> : null}
          {route === 'history' ? <HistoryScreen onLog={openLog} /> : null}
        </div>
      </main>

      <MobileTabs route={route} onRoute={go} />
      <LogSheet open={logOpen} onClose={() => setLogOpen(false)} initialTopic={logTopic} />
      <SettingsSheet open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  )
}
