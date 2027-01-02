import { useEffect, useRef, useState } from 'react'
import { random } from '../lib/random'
import type { Friend } from '../rules/friends'
import type { Round } from '../rules/rounds'
import { loadSave, writeSave, type Save } from '../state/save'
import { finishGame, guess, hide, isFinale, newcomers } from '../state/session'
import { Drift } from './Drift'
import { FinaleScene } from './FinaleScene'
import { forestStyle } from './pictures'
import { PlazaScreen } from './PlazaScreen'
import { RoundScene } from './RoundScene'
import { SeekHeader } from './SeekHeader'
import { prepareVoice } from './voice'
import './hide-and-seek.css'

export type Place = 'forest' | 'plaza'

export function HideAndSeek({ start, onHome }: { start: Place; onHome: () => void }) {
  const [place, setPlace] = useState<Place>(start)
  const [save, setSave] = useState<Save>(() => (start === 'forest' ? hide(loadSave(), random) : loadSave()))
  /** The round just won, which stays on screen until the arrow is pressed. */
  const [won, setWon] = useState<{ round: Round; atOnce: boolean } | null>(null)
  const [fresh, setFresh] = useState<Friend[]>([])
  /** Who moves into the plaza today. */
  const [moving, setMoving] = useState<Friend[]>([])
  const [serial, setSerial] = useState(0)
  // Two touches can arrive before React has drawn the first, so changes build on this and
  // not on the state of the last render.
  const latest = useRef(save)

  useEffect(prepareVoice, [])
  useEffect(() => writeSave(save), [save])

  const update = (next: Save) => {
    latest.current = next
    setSave(next)
  }
  const goOn = () => {
    setWon(null)
    setSerial((n) => n + 1)
    update(hide(latest.current, random))
  }

  if (place === 'plaza') {
    return (
      <PlazaScreen
        met={save.met} fresh={fresh} moving={moving} onHome={onHome}
        onPlay={() => {
          setFresh([])
          setMoving([])
          setPlace('forest')
          goOn()
        }}
      />
    )
  }
  const round = won?.round ?? save.round
  const night = round?.kind === 'shadow'
  return (
    <div className={`screen seek${night ? ' night' : ''}`} style={forestStyle}>
      <Drift />
      <SeekHeader onHome={onHome} party={save.party} />
      {round ? (
        <RoundScene
          key={serial}
          round={round}
          opening={(won ? save.party.length - 1 : save.party.length) === 0}
          teaching={save.met.length === 0}
          found={won}
          onGuess={(friend) => {
            const before = latest.current.round
            const { save: next, right } = guess(latest.current, friend)
            if (right && before) setWon({ round: before, atOnce: before.step === 0 })
            update(next)
            return right
          }}
          onNext={goOn}
        />
      ) : (
        isFinale(save) && (
          <FinaleScene
            key={serial} party={save.party} games={save.games}
            onNext={() => {
              setFresh(latest.current.party)
              setMoving(newcomers(latest.current))
              update(finishGame(latest.current, random))
              setPlace('plaza')
            }}
          />
        )
      )}
    </div>
  )
}
