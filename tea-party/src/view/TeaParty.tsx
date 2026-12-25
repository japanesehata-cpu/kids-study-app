import { useEffect, useRef, useState } from 'react'
import { random } from '../lib/random'
import { loadSave, writeSave, type Save } from '../state/save'
import { addTopping, addTreat, finishCake, giveTwin, invite, moveTopping, removeTreat, ringBell, takeFromTwin, type Served } from '../state/session'
import { CakeScreen } from './CakeScreen'
import { PartyScreen } from './PartyScreen'
import { ShelfScreen } from './ShelfScreen'
import { playDone } from './sounds'
import { prepareVoice } from './voice'
import './tea-party.css'

export type Place = 'party' | 'shelf'

export function TeaParty({ start, onHome }: { start: Place; onHome: () => void }) {
  const [place, setPlace] = useState<Place>(start)
  const [save, setSave] = useState<Save>(() => (start === 'party' ? invite(loadSave(), random) : loadSave()))
  const [served, setServed] = useState<Served | null>(null)
  const [fresh, setFresh] = useState(false)
  // Two touches can arrive before React has drawn the first, so changes build on this and
  // not on the state of the last render.
  const latest = useRef(save)

  useEffect(prepareVoice, [])
  useEffect(() => writeSave(save), [save])

  const update = (next: Save) => {
    latest.current = next
    setSave(next)
  }
  const nextGuest = () => {
    setServed(null)
    setFresh(false)
    update(invite(latest.current, random))
    setPlace('party')
  }

  if (place === 'shelf') return <ShelfScreen cakes={save.cakes} fresh={fresh} onHome={onHome} onPlay={nextGuest} />
  if (save.cake && !served) {
    return (
      <CakeScreen
        cake={save.cake}
        onAdd={(id, at) => update(addTopping(latest.current, id, at))}
        onMove={(index, at) => update(moveTopping(latest.current, index, at))}
        onDone={() => {
          playDone()
          update(finishCake(latest.current))
          setFresh(true)
          setPlace('shelf')
        }}
        onHome={onHome}
      />
    )
  }
  return (
    <PartyScreen
      save={save}
      served={served}
      onAdd={(treat) => update(addTreat(latest.current, treat))}
      onRemove={(index) => update(removeTreat(latest.current, index))}
      onGive={(to) => update(giveTwin(latest.current, to))}
      onTake={(from, toOther) => update(takeFromTwin(latest.current, from, toOther))}
      onRing={() => {
        const rung = ringBell(latest.current)
        if (!rung) return null
        update(rung.save)
        if (rung.save.order === null) setServed(rung.served)
        return rung.served
      }}
      onNext={nextGuest}
      onHome={onHome}
    />
  )
}
