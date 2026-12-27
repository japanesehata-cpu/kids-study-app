import { useEffect, useState } from 'react'
import { setBgm } from '../lib/bgm'
import { SoundParade, type Screen } from '../view/SoundParade'
import { ErrorBoundary } from './ErrorBoundary'
import { StartScreen } from './StartScreen'
import { setOnStart } from './appUpdate'

export function App() {
  const [open, setOpen] = useState<Screen | null>(null)
  const goHome = () => setOpen(null)

  useEffect(() => {
    setOnStart(open === null)
    setBgm(open === null)
  }, [open])

  return (
    <ErrorBoundary onReset={goHome}>
      {open ? <SoundParade screen={open} onHome={goHome} /> : <StartScreen onOpen={setOpen} />}
    </ErrorBoundary>
  )
}
