import { AnimatePresence } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { random } from '../lib/random'
import { daytimeOf } from '../rules/gifts'
import type { Round } from '../rules/rounds'
import { loadSave, writeSave, type Save } from '../state/save'
import { begin, isHome, nextTrip, use } from '../state/session'
import { AlbumScreen } from './AlbumScreen'
import { Drift } from './Drift'
import { HomeScene } from './HomeScene'
import { RoundScene } from './RoundScene'
import { TripHeader } from './TripHeader'
import { Backdrop } from './World'
import './going-home.css'

export type Screen = 'trip' | 'album'

export function GoingHome({ screen, onHome }: { screen: Screen; onHome: () => void }) {
  return screen === 'album' ? <AlbumScreen onHome={onHome} /> : <TripScreen onHome={onHome} />
}

function TripScreen({ onHome }: { onHome: () => void }) {
  // Whoever left at home comes back to the next trip.
  const [save, setSave] = useState<Save>(() => begin(nextTrip(loadSave()), random))
  /** What is on the screen. The record is ahead of it while the cat is still on her way. */
  const [shown, setShown] = useState<{ serial: number; round: Round | null; trips: number; step: number }>(() => ({ serial: 0, round: save.round, trips: save.trips, step: save.step }))
  // Two touches can arrive before React has drawn the first, so changes build on this and not
  // on the state of the last render.
  const latest = useRef(save)

  useEffect(() => writeSave(save), [save])

  const update = (next: Save) => {
    latest.current = next
    setSave(next)
  }
  const goOn = (next: Save) => {
    const begun = begin(next, random)
    update(begun)
    setShown(({ serial }) => ({ serial: serial + 1, round: begun.round, trips: begun.trips, step: begun.step }))
  }

  return (
    <div className="screen trip">
      <Backdrop daytime={daytimeOf(shown.trips)} />
      <Drift night={daytimeOf(shown.trips) === 'night'} />
      <TripHeader onHome={onHome} step={shown.step} />
      <div className="scenes">
        {/* Not initial={false}: the sparkles and photos inside would not play either. */}
        <AnimatePresence>
          {shown.round ? (
            <RoundScene
              key={shown.serial} first={shown.serial === 0} round={shown.round} teaching={shown.trips === 0 && shown.step === 0}
              onUse={(tool) => {
                const used = use(latest.current, tool)
                if (used) update(used.save)
                return used
              }}
              onDone={() => goOn(latest.current)}
            />
          ) : (
            isHome(save) && <HomeScene key={shown.serial} trips={shown.trips + 1} onNext={() => goOn(nextTrip(latest.current))} />
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
