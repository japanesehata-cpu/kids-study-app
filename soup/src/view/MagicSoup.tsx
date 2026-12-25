import { useEffect, useRef, useState } from 'react'
import { random } from '../lib/random'
import type { Ingredient } from '../rules/ingredients'
import { loadSave, writeSave, type Save } from '../state/save'
import { addIngredient, placeFriend, serve, startSoup, type Served } from '../state/session'
import { CastleScreen } from './CastleScreen'
import { KitchenScreen } from './KitchenScreen'
import { playNewIngredients, playReveal } from './sounds'
import './magic-soup.css'

export type Place = 'kitchen' | 'castle'

export function MagicSoup({ start = 'kitchen', onHome }: { start?: Place; onHome: () => void }) {
  const [view, setView] = useState<Place>(start)
  const [save, setSave] = useState<Save>(() => startSoup(loadSave(), random))
  const [served, setServed] = useState<Served | null>(null)
  const [fresh, setFresh] = useState<Ingredient[]>([])
  // Two touches can arrive before React has drawn the first, so changes build on this and
  // not on the state of the last render.
  const latest = useRef(save)

  useEffect(() => writeSave(save), [save])

  const update = (next: Save) => {
    latest.current = next
    setSave(next)
  }

  const nextSoup = () => {
    const unlocked = served?.unlocked ?? []
    setFresh(unlocked)
    if (unlocked.length > 0) playNewIngredients()
    setServed(null)
    update(startSoup(latest.current, random))
    setView('kitchen')
  }

  if (view === 'castle') {
    return (
      <CastleScreen
        friends={save.friends}
        onPlace={(index, x, y) => update(placeFriend(latest.current, index, x, y))}
        onHome={onHome}
        onKitchen={nextSoup}
      />
    )
  }
  return (
    <KitchenScreen
      save={save}
      served={served}
      fresh={fresh}
      onAdd={(ingredient) => update(addIngredient(latest.current, ingredient))}
      onServe={() => {
        const result = serve(latest.current, random)
        if (!result) return
        update(result.save)
        setServed(result.served)
        playReveal(result.served.friend.species, result.served.granted)
      }}
      onNext={nextSoup}
      onHome={onHome}
      onCastle={() => setView('castle')}
    />
  )
}
