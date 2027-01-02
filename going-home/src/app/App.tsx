import { useEffect, useState } from 'react'
import { GoingHome, type Screen } from '../view/GoingHome'
import { ErrorBoundary } from './ErrorBoundary'
import { StartScreen } from './StartScreen'
import { setOnStart } from './appUpdate'

export function App() {
  const [open, setOpen] = useState<Screen | null>(null)
  const goHome = () => setOpen(null)

  useEffect(() => setOnStart(open === null), [open])

  return <ErrorBoundary onReset={goHome}>{open ? <GoingHome screen={open} onHome={goHome} /> : <StartScreen onOpen={setOpen} />}</ErrorBoundary>
}
