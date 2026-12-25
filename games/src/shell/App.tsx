import { Suspense, useEffect, useState } from 'react'
import { ErrorBoundary } from './ErrorBoundary'
import { HomeScreen } from './HomeScreen'
import { setOnHome } from './appUpdate'
import type { GameEntry } from '../shared/gameTypes'

export function App() {
  const [open, setOpen] = useState<{ game: GameEntry; start?: string } | null>(null)
  const goHome = () => setOpen(null)

  useEffect(() => setOnHome(open === null), [open])

  return (
    <ErrorBoundary onReset={goHome}>
      {open ? (
        <Suspense fallback={null}>
          <open.game.Game start={open.start} onHome={goHome} />
        </Suspense>
      ) : (
        <HomeScreen onOpen={(game, start) => setOpen({ game, start })} />
      )}
    </ErrorBoundary>
  )
}
