import { useEffect, useRef, useState } from 'react'
import { random } from '../lib/random'
import { isFinery, type Ingredient } from '../rules/ingredients'
import { loadSave, writeSave, type Save } from '../state/save'
import { addIngredient, placeFriend, serve, startSoup, type Served } from '../state/session'
import { CastleScreen } from './CastleScreen'
import { KitchenScreen } from './KitchenScreen'
import type { Species } from '../rules/friends'
import { playReveal } from './sounds'
import './magic-soup.css'

export type Place = 'kitchen' | 'castle'

/** Starts a soup, and tells which ingredients are new on the shelf. */
function begin(before: Save): { save: Save; fresh: Ingredient[] } {
  const save = startSoup(before, random)
  return { save, fresh: save.shelf.filter((i) => !before.shelf.includes(i)) }
}

export function MagicSoup({ start = 'kitchen', onHome }: { start?: Place; onHome: () => void }) {
  const [view, setView] = useState<Place>(start)
  // Opened at the castle, the soup starts later: new ingredients must be seen arriving.
  const [first] = useState(() => (start === 'kitchen' ? begin(loadSave()) : { save: loadSave(), fresh: [] }))
  const [save, setSave] = useState<Save>(first.save)
  const [served, setServed] = useState<Served | null>(null)
  const [fresh, setFresh] = useState<Ingredient[]>(first.fresh)
  /** Who came out of this soup, or for it, and has never lived in the castle. */
  const [newcomer, setNewcomer] = useState<Species | null>(null)
  // Two touches can arrive before React has drawn the first, so changes build on this and
  // not on the state of the last render.
  const latest = useRef(save)

  useEffect(() => writeSave(save), [save])

  const update = (next: Save) => {
    latest.current = next
    setSave(next)
  }

  const nextSoup = () => {
    const next = begin(latest.current)
    // New finery stays new until its shelf has been out, which takes a treat.
    const unseen = served || latest.current.pot.length > 0 ? [] : fresh.filter(isFinery)
    setFresh(next.fresh.length > 0 ? next.fresh : unseen)
    setServed(null)
    setNewcomer(null)
    update(next.save)
    setView('kitchen')
  }

  if (view === 'castle') {
    return (
      <CastleScreen
        friends={save.friends}
        shelf={save.shelf}
        newcomer={newcomer}
        onPlace={(species, x, y) => update(placeFriend(latest.current, species, x, y))}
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
      movesIn={newcomer !== null}
      onAdd={(ingredient) => update(addIngredient(latest.current, ingredient))}
      onServe={() => {
        const before = latest.current.friends
        const result = serve(latest.current)
        if (!result) return
        const last = result.save.friends.at(-1)!.species
        setNewcomer(before.some(({ species }) => species === last) ? null : last)
        update(result.save)
        setServed(result.served)
        playReveal(result.served.friend.species, result.served.granted)
      }}
      onNext={newcomer ? () => setView('castle') : nextSoup}
      onHome={onHome}
      onCastle={() => setView('castle')}
    />
  )
}
