import { AnimatePresence, motion, useAnimationControls } from 'framer-motion'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { BigButton } from '../lib/BigButton'
import { SLIP, usePress } from '../lib/usePress'
import { ANIMAL_OF, type Special } from '../rules/friends'
import { POT_SIZE, SHELF_ORDER, SHELVES, TREAT_ROWS, fits, isFinery, isTreat, type Ingredient } from '../rules/ingredients'
import { lookOf } from '../rules/look'
import { animalOf, cluesFor, customerOf, matchedIn, type Wish } from '../rules/wish'
import type { Save } from '../state/save'
import type { Served } from '../state/session'
import { Friend } from './Friend'
import { FriendArt } from './FriendArt'
import { GuideHand, type Gesture } from './GuideHand'
import { IconArt } from './IconArt'
import { IngredientArt } from './IngredientArt'
import { pictureUrl } from './pictures'
import { Pot } from './Pot'
import { PotArt } from './PotArt'
import { PrincessArt, type Pose } from './PrincessArt'
import { SoupHeader } from './SoupHeader'
import { playCustomer, playGiggle, playHold, playNewIngredients, playPeek, playPlop } from './sounds'
import { INGREDIENT_NAMES, S, SPECIES_NAMES } from './strings'
import { useJoy } from './useJoy'
import { createTouches, useCarry, type Touches } from './useCarry'

/** Dropping near the pot is good enough. */
const POT_REACH = 36
/** The friend has fully arrived; before this, the last stirring taps would skip the reveal. */
const REVEAL_MS = 1500
/** The wish is answered when the friend can be compared with it (magic-soup.css, .granted). */
const HEART_AFTER_S = 1.1
/** A finger still tapping the treat must not add the finery that takes its place. */
const SHELF_CLOSED_MS = 400
const FINERY_ROWS = SHELF_ORDER.map((shelf) => SHELVES[shelf])
const HINT_AFTER_MS = 5000
const FIRST_HINT_AFTER_MS = 900

interface Props {
  save: Save
  served: Served | null
  /** New on the shelves with this soup. */
  fresh: Ingredient[]
  /** Somebody new is about to move into the castle. */
  movesIn: boolean
  onAdd: (ingredient: Ingredient) => void
  onServe: () => void
  onNext: () => void
  onHome: () => void
  onCastle: () => void
}

interface Flight {
  key: number
  id: Ingredient
  size: number
  from: { x: number; y: number }
  to: { x: number; y: number }
}

const centreOf = (el: Element | null) => {
  const r = el?.getBoundingClientRect()
  return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : { x: 0, y: 0 }
}

export function KitchenScreen({ save, served, fresh, movesIn, onAdd, onServe, onNext, onHome, onCastle }: Props) {
  const potRef = useRef<HTMLButtonElement>(null)
  const [touches] = useState(createTouches)
  const flightKey = useRef(0)
  const [flights, setFlights] = useState<Flight[]>([])
  const phase = served ? 'reveal' : save.pot.length === POT_SIZE ? 'stir' : 'choose'
  // Behind the friend who has just come, the shelf stays the one that went down.
  const forTreats = !served && save.pot.length === 0
  const isHere = forTreats ? isTreat : isFinery
  const shelf = save.shelf.filter(isHere)
  const freshHere = fresh.filter(isHere)
  const wish = served ? served.wish : save.wish
  const customer = wish && customerOf(wish)
  const clues = cluesFor(save.wish, save.pot)
  const { shown: arrived } = useDelay(phase === 'reveal', REVEAL_MS)
  const hint = useIdleHint(phase, save.pot.length, save.guideDone ? HINT_AFTER_MS : FIRST_HINT_AFTER_MS)

  const arriving = phase === 'choose' && save.pot.length < 2 ? freshHere.join() : ''
  useEffect(() => {
    if (arriving) playNewIngredients()
  }, [arriving])

  useEffect(() => {
    if (customer) playCustomer()
  }, [customer])

  const add = (id: Ingredient, el: HTMLElement) => {
    if (served || !fits(save.pot, id)) return
    const box = el.getBoundingClientRect()
    const pot = centreOf(potRef.current)
    setFlights((all) => [...all, { key: ++flightKey.current, id, size: box.width, from: centreOf(el), to: { x: pot.x, y: pot.y - 20 } }])
    playPlop(save.pot.length)
    if (isTreat(id)) playPeek(ANIMAL_OF[id])
    onAdd(id)
  }

  const overPot = (el: HTMLElement) => {
    const pot = potRef.current?.getBoundingClientRect()
    const { x, y } = centreOf(el)
    if (!pot) return false
    return x > pot.left - POT_REACH && x < pot.right + POT_REACH && y > pot.top - POT_REACH && y < pot.bottom + POT_REACH
  }

  // The first drags show the first treat and different finery; later ones what is asked for.
  const hinted = clues[0] ?? shelf[(Math.max(0, save.pot.length - 1) * 2) % shelf.length]
  const gesture: Gesture | null = !hint
    ? null
    : phase === 'choose'
      ? { kind: 'carry', from: `[data-ingredient="${hinted}"]`, to: '.soup-pot' }
      : phase === 'stir'
        ? { kind: 'stir', at: '.soup-pot' }
        : arrived
          ? { kind: 'tap', at: '.soup-next' }
          : null

  return (
    <div className="screen soup-kitchen" style={{ backgroundImage: `url(${pictureUrl('kitchen')})` }} data-phase={phase}>
      <SoupHeader onHome={onHome}>
        <BigButton className="icon" label={S.castle} onClick={onCastle}>
          <IconArt icon="castle" />
        </BigButton>
      </SoupHeader>

      <div className="soup-stage">
        {/* Behind everybody: nothing may cover a face. */}
        {served?.granted && <Hearts />}
        <motion.div
          className="soup-princess"
          animate={served?.granted ? { y: [0, -16, 0], rotate: [0, -5, 5, 0] } : { y: 0, rotate: 0 }}
          transition={served?.granted ? { duration: 0.7, repeat: 5, delay: 1.2 } : { duration: 0.2 }}
        >
          <Princess pose={phase === 'reveal' ? 'joy' : (save.pot.length as Pose)} />
        </motion.div>
        <AnimatePresence>
          {wish && <WishBubble key="wish" wish={wish} served={served} />}
          {customer && <Stool key="stool" />}
          {customer && <Customer key={customer} species={customer} happy={served?.granted ?? false} />}
        </AnimatePresence>
        {/* The number of this soup: a friend counts as soon as it is served. */}
        <Pot key={save.totalFriends - (served ? 1 : 0)} ref={potRef} pot={served ? served.friend.ingredients : save.pot} phase={phase} onServe={onServe} />
        {served && <Arrival served={served} />}
      </div>

      <div className="soup-counter">
        <Shelves key={forTreats ? 'treats' : 'finery'} open={phase === 'choose'}>
          {(forTreats ? TREAT_ROWS : FINERY_ROWS).map((row) => (
            <div key={row[0]} className="soup-shelf">
              {shelf
                .filter((id) => row.some((other) => other === id))
                .map((id) => (
                  <ShelfItem key={id} id={id} touches={touches} fresh={freshHere.indexOf(id)} clue={clues.includes(id)} overPot={overPot} onAdd={add} />
                ))}
            </div>
          ))}
        </Shelves>
        {arrived && (
          <motion.div className="soup-next-place" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 16 }}>
            <BigButton className={`soup-again soup-next${movesIn ? ' soup-to-castle' : ''}`} label={movesIn ? S.toCastle : S.kitchen} onClick={onNext}>
              {movesIn ? <IconArt icon="castle" /> : <PotArt pot={[]} stirred={0} />}
            </BigButton>
          </motion.div>
        )}
      </div>

      {flights.map((f) => (
        <motion.span
          key={f.key}
          className="soup-flight"
          style={{ width: f.size, height: f.size, marginLeft: -f.size / 2, marginTop: -f.size / 2 }}
          initial={{ x: f.from.x, y: f.from.y, scale: 1 }}
          animate={{ x: f.to.x, y: [f.from.y, Math.min(f.from.y, f.to.y) - 70, f.to.y], scale: [1, 1.15, 0.5], rotate: 200 }}
          transition={{ duration: 0.36, ease: 'easeIn' }}
          onAnimationComplete={() => setFlights((all) => all.filter((other) => other.key !== f.key))}
        >
          <IngredientArt id={f.id} />
        </motion.span>
      ))}
      {gesture && <GuideHand key={JSON.stringify(gesture)} gesture={gesture} />}
    </div>
  )
}

/** Rises into view, and sinks away when the pot is full. */
function Shelves({ open, children }: { open: boolean; children: ReactNode }) {
  const { shown: ready } = useDelay(open, SHELF_CLOSED_MS)
  return (
    <motion.div
      className="soup-shelves"
      initial={{ y: 60, opacity: 0 }}
      animate={open ? { y: 0, opacity: 1 } : { y: 60, opacity: 0, transitionEnd: { visibility: 'hidden' } }}
      transition={{ duration: 0.3 }}
      style={{ visibility: 'visible', pointerEvents: ready ? 'auto' : 'none' }}
      aria-hidden={!open}
    >
      {children}
    </motion.div>
  )
}

/** True once `on` has lasted for `ms`. */
function useDelay(on: boolean, ms: number) {
  const [shown, setShown] = useState(false)
  useEffect(() => {
    if (!on) return
    const timer = setTimeout(() => setShown(true), ms)
    return () => {
      clearTimeout(timer)
      setShown(false)
    }
  }, [on, ms])
  return { shown: on && shown }
}

/** Shows the hand when no finger has touched or moved for a while, and hides it as soon as
 * one does. A finger that only rests on the screen does not hold it back. */
function useIdleHint(phase: string, count: number, ms: number): boolean {
  const [idle, setIdle] = useState(false)
  useEffect(() => {
    let timer = setTimeout(() => setIdle(true), ms)
    const restart = () => {
      setIdle(false)
      clearTimeout(timer)
      timer = setTimeout(() => setIdle(true), HINT_AFTER_MS)
    }
    const signs = ['pointerdown', 'pointermove', 'pointerup']
    for (const sign of signs) window.addEventListener(sign, restart, true)
    return () => {
      setIdle(false)
      clearTimeout(timer)
      for (const sign of signs) window.removeEventListener(sign, restart, true)
    }
  }, [phase, count, ms])
  return idle
}

interface ItemProps {
  id: Ingredient
  touches: Touches
  /** Its turn among the new ingredients, or -1. */
  fresh: number
  clue: boolean
  overPot: (el: HTMLElement) => boolean
  onAdd: (id: Ingredient, el: HTMLElement) => void
}

function ShelfItem({ id, touches, fresh, clue, overPot, onAdd }: ItemProps) {
  const { x, y, handlers } = useCarry({
    touches,
    slack: SLIP,
    onHold: playHold,
    onTap: (el) => onAdd(id, el),
    onDrop: (el) => {
      if (!overPot(el)) return false
      onAdd(id, el)
      return true
    },
  })
  return (
    // The princess puts new ingredients down one after the other.
    <motion.span
      className="soup-item-place"
      initial={fresh >= 0 ? { y: -260, scale: 0 } : false}
      animate={{ y: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 120, damping: 13, delay: 0.3 + fresh * 0.35 }}
    >
      <motion.button
        type="button"
        className={`soup-item${clue ? ' clue' : ''}`}
        data-ingredient={id}
        aria-label={INGREDIENT_NAMES[id]}
        style={{ x, y }}
        whileTap={{ scale: 1.25, zIndex: 5 }}
        {...handlers}
      >
        <IngredientArt id={id} />
      </motion.button>
    </motion.span>
  )
}

/** Tickle her and she laughs. */
function Princess({ pose }: { pose: Pose }) {
  const controls = useAnimationControls()
  const press = usePress(() => {
    playGiggle()
    void controls.start({ y: [0, -14, 0, -8, 0], rotate: [0, -4, 4, -2, 0], transition: { duration: 0.6 } })
  })
  return (
    <motion.button type="button" className="soup-plain soup-princess-body" aria-label={S.princess} animate={controls} {...press}>
      <PrincessArt pose={pose} />
    </motion.button>
  )
}

/** What the customer stands on: anybody on the floor would be hidden behind the pot. */
function Stool() {
  return (
    <motion.span className="soup-stool" initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} exit={{ scaleY: 0, transition: { delay: 0.3 } }} transition={{ duration: 0.25 }}>
      <i />
      <i />
    </motion.span>
  )
}

/** Walks in from the right and waits beside the pot. Once the wish is granted, moves to the castle,
 * the way of the button at the top. */
function Customer({ species, happy }: { species: Special; happy: boolean }) {
  const { controls, rejoice } = useJoy(species)
  const press = usePress(rejoice)
  return (
    <motion.div
      className="soup-customer"
      initial={{ x: '130%', y: 0 }}
      animate={{ x: 0, y: [0, -14, 0, -14, 0], transition: { duration: 0.9, delay: 0.2 } }}
      exit={{ x: '-110%', y: '-230%', scale: 0.2, opacity: [1, 1, 0], transition: { duration: 0.8, ease: 'easeIn' } }}
    >
      <motion.button
        type="button"
        className="soup-plain"
        aria-label={SPECIES_NAMES[species]}
        {...press}
        animate={happy ? { y: [0, -22, 0], rotate: [0, 6, -6, 0] } : { y: 0, rotate: 0 }}
        transition={happy ? { duration: 0.7, repeat: 5, delay: 1.3 } : { duration: 0.2 }}
      >
        <motion.span className="soup-friend-art" animate={controls}>
          <FriendArt species={species} look={lookOf([])} />
        </motion.span>
      </motion.button>
    </motion.div>
  )
}

function Hearts() {
  return [0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
    <motion.span
      key={i}
      className="soup-heart"
      style={{ left: `${1 + i * 13}%` }}
      initial={{ y: 130, opacity: 0, scale: 0.4 }}
      animate={{ y: -190, opacity: [0, 1, 1, 0], scale: 1 }}
      transition={{ duration: 1.9, delay: 1.1 + (i % 4) * 0.22, repeat: 1 }}
    >
      <IconArt icon={i % 2 ? 'heart' : 'sparkle'} />
    </motion.span>
  ))
}

/** Steam, a shadow, and out jumps the friend, with what was in the soup below it. */
function Arrival({ served }: { served: Served }) {
  const { friend, granted } = served
  const { controls, rejoice } = useJoy(friend.species)
  const press = usePress(rejoice)
  return (
    <div className="soup-arrival">
      {[-1, 0, 1].map((side) => (
        <motion.span
          key={side}
          className="soup-steam"
          initial={{ x: side * 46, y: 60, scale: 0.2, opacity: 0 }}
          animate={{ x: side * 92, y: -70, scale: 1.7, opacity: [0, 0.95, 0] }}
          transition={{ duration: 1.1, delay: 0.1 + Math.abs(side) * 0.1 }}
        />
      ))}
      <motion.div
        className="soup-arrival-jump"
        initial={{ y: 120, scale: 0.2 }}
        animate={{ y: [120, 40, -50, 0], scale: [0.2, 0.6, 1.1, 1] }}
        transition={{ duration: 1, delay: 0.3, times: [0, 0.4, 0.75, 1] }}
      >
        <motion.button
          type="button"
          className="soup-arrival-friend"
          aria-label={`${SPECIES_NAMES[friend.species]}（${labelOf(friend.ingredients)}）`}
          {...press}
          animate={granted ? { rotate: [0, -8, 8, 0], y: [0, -20, 0] } : { rotate: [0, -3, 3, 0] }}
          transition={{ duration: granted ? 0.7 : 1.8, repeat: granted ? 5 : Infinity, delay: 1.3 }}
        >
          <Friend friend={friend} controls={controls} />
          {/* The same friend in a single pale colour: a shape first, and then who it is. */}
          <motion.span className="soup-friend-art soup-shade" initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ duration: 0.25, delay: 0.75 }}>
            <FriendArt species={friend.species} look={lookOf(friend.ingredients)} />
          </motion.span>
        </motion.button>
      </motion.div>
      <div className="soup-recipe">
        {friend.ingredients.map((id, i) => (
          <motion.span key={i} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', delay: 1.1 + i * 0.12 }}>
            <IngredientArt id={id} />
          </motion.span>
        ))}
      </div>
    </div>
  )
}

const labelOf = (ingredients: Ingredient[]) => ingredients.map((i) => INGREDIENT_NAMES[i]).join('・')

function WishBubble({ wish, served }: { wish: Wish; served: Served | null }) {
  const animal = animalOf(wish)
  const matched = served ? matchedIn(wish, served.friend.ingredients) : []
  const glow = served?.friend.species === animal ? (['animal', ...matched] as const) : matched
  return (
    <motion.div
      className="soup-wish"
      role="img"
      aria-label={`${S.wish}：${SPECIES_NAMES[animal]}（${labelOf(wish.wanted)}）`}
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      exit={{ scale: 0 }}
      transition={{ type: 'spring', stiffness: 220, damping: 15 }}
    >
      <FriendArt species={animal} look={lookOf(wish.wanted)} glow={[...glow]} />
      <motion.span
        className={`soup-wish-heart${served?.granted ? ' granted' : ''}`}
        animate={{ scale: served?.granted ? [1, 1.9, 1.5] : 1 }}
        transition={{ duration: 0.6, delay: served?.granted ? HEART_AFTER_S : 0 }}
      >
        <IconArt icon="heart" />
      </motion.span>
    </motion.div>
  )
}
