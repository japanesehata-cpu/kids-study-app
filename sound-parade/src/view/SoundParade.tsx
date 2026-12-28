import { useEffect, useRef, useState } from 'react'
import { random } from '../lib/random'
import { placeOf } from '../rules/company'
import type { Round } from '../rules/rounds'
import { loadSave, writeSave, type Save } from '../state/save'
import { answer, begin, isMaking, march, nextParade } from '../state/session'
import { prepareInstruments } from './instruments'
import { MakeScene } from './MakeScene'
import { ParadeHeader } from './ParadeHeader'
import { RoundScene } from './RoundScene'
import { ShelfScreen } from './ShelfScreen'
import './sound-parade.css'

export type Screen = 'parade' | 'shelf'

export function SoundParade({ screen, onHome }: { screen: Screen; onHome: () => void }) {
  useEffect(() => void prepareInstruments(), [])
  return screen === 'shelf' ? <ShelfScreen onHome={onHome} /> : <ParadeScreen onHome={onHome} />
}

function ParadeScreen({ onHome }: { onHome: () => void }) {
  // Whoever left after the march comes back to the next parade.
  const [save, setSave] = useState<Save>(() => begin(nextParade(loadSave()), random))
  /** The round just finished, which stays on screen until it goes on. */
  const [won, setWon] = useState<Round | null>(null)
  const [serial, setSerial] = useState(0)
  // Two touches can arrive before React has drawn the first, so changes build on this and
  // not on the state of the last render.
  const latest = useRef(save)

  useEffect(() => writeSave(save), [save])

  const update = (next: Save) => {
    latest.current = next
    setSave(next)
  }
  const goOn = (next: Save) => {
    setWon(null)
    setSerial((n) => n + 1)
    update(begin(next, random))
  }

  const round = won ?? save.round
  return (
    <div className="screen parade">
      <ParadeHeader onHome={onHome} step={save.step} />
      {round ? (
        <RoundScene
          key={serial} round={round} place={placeOf(save.parades)} teaching={save.parades === 0 && save.step === 0}
          onAnswer={(count) => {
            const { save: next, right } = answer(latest.current, count)
            if (right) setWon(latest.current.round)
            update(next)
            return right
          }}
          onNext={() => goOn(latest.current)}
        />
      ) : (
        isMaking(save) && (
          <MakeScene
            key={serial} parades={save.parades} marched={save.marched} onMarch={(unit) => update(march(latest.current, unit))}
            onNext={() => goOn(nextParade(latest.current))}
          />
        )
      )}
    </div>
  )
}
