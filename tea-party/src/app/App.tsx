import { useEffect, useState } from 'react'
import { TeaParty, type Place } from '../view/TeaParty'
import { ErrorBoundary } from './ErrorBoundary'
import { StartScreen } from './StartScreen'
import { setOnStart } from './appUpdate'

export function App() {
  const [open, setOpen] = useState<Place | null>(null)
  const goHome = () => setOpen(null)

  useEffect(() => setOnStart(open === null), [open])

  return (
    <ErrorBoundary onReset={goHome}>
      {open ? <TeaParty start={open} onHome={goHome} /> : <StartScreen onOpen={setOpen} />}
    </ErrorBoundary>
  )
}
