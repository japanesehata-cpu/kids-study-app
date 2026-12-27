import { useEffect, useRef, useState } from 'react'
import { random } from '../lib/random'
import { newcomerAfter, placeOf } from '../rules/company'
import type { Round } from '../rules/rounds'
import { loadSave, writeSave, type Save } from '../state/save'
import { begin, choose, enter, isFree, march, nextParade, take } from '../state/session'
import { FreeScene } from './FreeScene'
import { prepareInstruments } from './instruments'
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
  const [save, setSave] = useState<Save>(() => begin(loadSave(), random))
  /** The round just finished, which stays on screen until the arrow is pressed. */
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
          key={serial} round={round} place={placeOf(save.parades)} teaching={save.parades === 0 && (won ? save.step - 1 : save.step) === 0}
          onChoose={(option) => {
            const result = choose(latest.current, option)
            if (result.right && !result.save.round) setWon(result.round)
            update(result.save)
            return result
          }}
          onNext={() => goOn(latest.current)}
        />
      ) : (
        isFree(save) && (
          <FreeScene
            key={serial} save={save}
            onEnter={(friend, chosen) => {
              const { save: next, place } = enter(latest.current, friend, chosen)
              update(next)
              return { row: next.row, place }
            }}
            onTake={(instrument, chosen) => {
              update(take(latest.current, instrument, chosen))
              return latest.current.row
            }}
            onMarch={() => {
              const before = latest.current
              update(march(before))
              return before.marched ? null : newcomerAfter(before.parades)
            }}
            onNext={() => goOn(nextParade(latest.current, random))}
          />
        )
      )}
    </div>
  )
}
