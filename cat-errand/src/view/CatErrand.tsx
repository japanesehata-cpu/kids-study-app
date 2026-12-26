import { useEffect, useRef, useState } from 'react'
import { random } from '../lib/random'
import type { Round, Run } from '../rules/round'
import { newsAfter } from '../rules/town'
import { loadSave, writeSave, type Save } from '../state/save'
import { launch, layCard, play, takeCard } from '../state/session'
import { ErrandScreen } from './ErrandScreen'
import { TownScreen } from './TownScreen'
import { prepareVoice } from './voice'
import './cat-errand.css'

export type Place = 'errand' | 'town'

export function CatErrand({ start, onHome }: { start: Place; onHome: () => void }) {
  const [place, setPlace] = useState<Place>(start)
  const [save, setSave] = useState<Save>(() => (start === 'errand' ? play(loadSave(), random) : loadSave()))
  // An arrival is kept at once, but the finished round stays in sight until it has been played.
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
    setPlace('errand')
  }

  const shown = finished ?? (save.round && { round: save.round, rounds: save.rounds })
  if (place === 'town' || !shown) return <TownScreen rounds={save.rounds} news={arrived ? newsAfter(save.rounds) : null} onPlay={begin} onHome={onHome} />
  return (
    <ErrandScreen
      key={shown.rounds}
      round={shown.round}
      rounds={shown.rounds}
      onLay={(card) => update(layCard(latest.current, card))}
      onTake={(at) => update(takeCard(latest.current, at))}
      onLaunch={onLaunch}
      onArrive={() => {
        setArrived(true)
        setPlace('town')
      }}
      onHome={onHome}
    />
  )
}
