import { useEffect, useRef, useState } from 'react'
import { random } from '../lib/random'
import type { Round, Run } from '../rules/round'
import { newsAfter } from '../rules/town'
import { loadSave, writeSave, type Save } from '../state/save'
import { launch, layCard, play, takeCard, type Arrival } from '../state/session'
import { ErrandScreen } from './ErrandScreen'
import { TownScreen } from './TownScreen'
import { prepareVoice } from './voice'
import './cat-errand.css'

export type Place = 'errand' | 'town'

export function CatErrand({ start, onHome }: { start: Place; onHome: () => void }) {
  const [place, setPlace] = useState<Place>(start)
  const [save, setSave] = useState<Save>(() => (start === 'errand' ? play(loadSave(), random) : loadSave()))
  // An arrival is kept at once, but the finished round stays in sight until it has been played.
  const [finished, setFinished] = useState<{ round: Round; rounds: number; row: number; arrival: Arrival } | null>(null)
  const [arrived, setArrived] = useState<Arrival | null>(null)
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
    const { round, rounds, row } = latest.current
    const launched = launch(latest.current)
    if (!launched || !round) return null
    if (launched.arrival) setFinished({ round, rounds, row, arrival: launched.arrival })
    update(launched.save)
    return launched.run
  }
  const begin = () => {
    update(play(latest.current, random))
    setFinished(null)
    setArrived(null)
    setPlace('errand')
  }

  const shown = finished ?? (save.round && { round: save.round, rounds: save.rounds, row: save.row })
  if (place === 'town' || !shown) return <TownScreen rounds={save.rounds} arrival={arrived} news={arrived ? newsAfter(save.rounds) : null} onPlay={begin} onHome={onHome} />
  return (
    <ErrandScreen
      key={shown.rounds}
      round={shown.round}
      rounds={shown.rounds}
      row={shown.row}
      onLay={(card) => update(layCard(latest.current, card))}
      onTake={(at) => update(takeCard(latest.current, at))}
      onLaunch={onLaunch}
      onArrive={() => {
        setArrived(finished?.arrival ?? null)
        setPlace('town')
      }}
      onHome={onHome}
    />
  )
}
