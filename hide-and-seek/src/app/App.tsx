import { useEffect, useState } from 'react'
import { HideAndSeek, type Place } from '../view/HideAndSeek'
import { ErrorBoundary } from './ErrorBoundary'
import { StartScreen } from './StartScreen'
import { setOnStart } from './appUpdate'

export function App() {
  const [open, setOpen] = useState<Place | null>(null)
  const goHome = () => setOpen(null)

  useEffect(() => setOnStart(open === null), [open])

  return (
    <ErrorBoundary onReset={goHome}>
      {open ? <HideAndSeek start={open} onHome={goHome} /> : <StartScreen onOpen={setOpen} />}
    </ErrorBoundary>
  )
}
