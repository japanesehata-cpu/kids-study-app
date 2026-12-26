import { useEffect, useState } from 'react'
import { CatErrand, type Place } from '../view/CatErrand'
import { ErrorBoundary } from './ErrorBoundary'
import { StartScreen } from './StartScreen'
import { setOnStart } from './appUpdate'

export function App() {
  const [open, setOpen] = useState<Place | null>(null)
  const goHome = () => setOpen(null)

  useEffect(() => setOnStart(open === null), [open])

  return (
    <ErrorBoundary onReset={goHome}>
      {open ? <CatErrand start={open} onHome={goHome} /> : <StartScreen onOpen={setOpen} />}
    </ErrorBoundary>
  )
}
