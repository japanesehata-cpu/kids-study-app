import { useEffect, useRef, useState } from 'react'
import { random } from '../lib/random'
import { giftAfter } from '../rules/islands'
import type { Round, Run } from '../rules/round'
import { loadSave, writeSave, type Save } from '../state/save'
import { drawTo, launch, play, turnPiece } from '../state/session'
import { IslandScreen } from './IslandScreen'
import { RoadScreen } from './RoadScreen'
import { prepareVoice } from './voice'
import './rainbow-path.css'

export type Place = 'road' | 'island'

export function RainbowPath({ start, onHome }: { start: Place; onHome: () => void }) {
  const [place, setPlace] = useState<Place>(start)
  const [save, setSave] = useState<Save>(() => (start === 'road' ? play(loadSave(), random) : loadSave()))
  // An arrival is kept at once, but the finished road stays in sight until the unicorn is in.
  const [finished, setFinished] = useState<{ round: Round; rounds: number } | null>(null)
  const [arrived, setArrived] = useState(false)
  // Two touches can come before React has drawn the first, so changes build on this and not
  // on the state of the last render.
  const latest = useRef(save)

  useEffect(prepareVoice, [])
  useEffect(() => writeSave(save), [save])

  const update = (next: Save) => {
    latest.current = next
    setSave(next)
  }
  const onLaunch = (): Run | null => {
    const { round, rounds } = latest.current
    const launched = launch(latest.current)
    if (!launched || !round) return null
    if (launched.run.arrived) setFinished({ round, rounds })
    update(launched.save)
    return launched.run
  }
  const begin = () => {
    update(play(latest.current, random))
    setFinished(null)
    setArrived(false)
    setPlace('road')
  }

  const shown = finished ?? (save.round && { round: save.round, rounds: save.rounds })
  if (place === 'island' || !shown) return <IslandScreen rounds={save.rounds} gift={arrived ? giftAfter(save.rounds) : null} onPlay={begin} onHome={onHome} />
  return (
    <RoadScreen
      key={shown.rounds}
      round={shown.round}
      rounds={shown.rounds}
      onTurn={(cell) => update(turnPiece(latest.current, cell))}
      onDraw={(cell) => update(drawTo(latest.current, cell))}
      onLaunch={onLaunch}
      onArrive={() => {
        setArrived(true)
        setPlace('island')
      }}
      onHome={onHome}
    />
  )
}
