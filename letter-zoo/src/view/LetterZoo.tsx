import { useEffect, useRef, useState } from 'react'
import { random } from '../lib/random'
import { unfinishedArea, type Area } from '../rules/animals'
import { loadSave, writeSave, type Save } from '../state/save'
import { advance, boardOf, explore, findWord, nextArea, type Arrival } from '../state/session'
import { ExploreScreen } from './ExploreScreen'
import { ZooScreen } from './ZooScreen'
import { prepareVoices } from './voice'
import './letter-zoo.css'

export type Place = 'explore' | 'zoo'

export function LetterZoo({ start, onHome }: { start: Place; onHome: () => void }) {
  const [place, setPlace] = useState<Place>(start)
  const [save, setSave] = useState<Save>(() => (start === 'explore' ? explore(loadSave(), undefined, random) : loadSave()))
  const [arrival, setArrival] = useState<Arrival | null>(null)
  // Two touches can arrive before React has drawn the first, so changes build on this and
  // not on the state of the last render.
  const latest = useRef(save)

  useEffect(prepareVoices, [])
  useEffect(() => writeSave(save), [save])

  const update = (next: Save) => {
    latest.current = next
    setSave(next)
  }
  const play = (area: Area) => {
    // Straight after a round the game leads on by itself; an area the child went to is hers.
    const here = arrival?.area === area ? nextArea(latest.current.finds, area) : area
    update(explore(latest.current, here, random))
    setArrival(null)
    setPlace('explore')
  }

  const board = boardOf(save)
  if (place === 'zoo' || !save.round || !board) {
    return <ZooScreen finds={save.finds} start={arrival?.area ?? unfinishedArea(save.finds) ?? 'garden'} arrival={arrival} onPlay={play} onHome={onHome} />
  }
  return (
    <ExploreScreen
      key={`${save.rounds}-${save.round.at}`}
      round={save.round}
      board={board}
      finds={save.finds}
      first={save.rounds === 0}
      onFind={(index, helped) => update(findWord(latest.current, index, helped))}
      onDone={() => {
        const next = advance(latest.current)
        update(next.save)
        if (next.arrival) {
          setArrival(next.arrival)
          setPlace('zoo')
        }
      }}
      onHome={onHome}
    />
  )
}
