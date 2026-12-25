import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useRef, useState, type PointerEvent, type RefObject } from 'react'
import { BigButton } from '../lib/BigButton'
import { POT_SIZE, SHELF_ORDER, availableIngredients, shelfOf, type Ingredient } from '../rules/ingredients'
import { lookOf } from '../rules/look'
import { cluesFor, type Wish } from '../rules/wish'
import type { Save } from '../state/save'
import type { Served } from '../state/session'
import { Friend } from './Friend'
import { FriendArt } from './FriendArt'
import { GuideHand, type Gesture } from './GuideHand'
import { IngredientArt } from './IngredientArt'
import { PotArt } from './PotArt'
import { PrincessArt } from './PrincessArt'
import { SoupHeader } from './SoupHeader'
import { playHold, playPlop, playStir } from './sounds'
import { INGREDIENT_NAMES, S } from './strings'
import { useJoy } from './useJoy'
import { createLock, useCarry, type CarryLock } from './useCarry'

/** docs/functional-design.md 3.13: about three laps, or five taps. */
const LAPS_TO_STIR = 3
const TAPS_TO_STIR = 5
/** Dropping near the pot is good enough. */
const POT_REACH = 36
/** The friend has fully arrived; before this, the last stirring taps would skip the reveal. */
const REVEAL_MS = 1500
const HINT_AFTER_MS = 5000
const FIRST_HINT_AFTER_MS = 900

interface Props {
  save: Save
  served: Served | null
  /** New on the shelves with this soup. */
  fresh: Ingredient[]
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

export function KitchenScreen({ save, served, fresh, onAdd, onServe, onNext, onHome, onCastle }: Props) {
  const potRef = useRef<HTMLButtonElement>(null)
  const [lock] = useState(createLock)
  const flightKey = useRef(0)
  const [flights, setFlights] = useState<Flight[]>([])
  const phase = served ? 'reveal' : save.pot.length === POT_SIZE ? 'stir' : 'choose'
  const shelves = availableIngredients(save.totalFriends)
  const clues = cluesFor(save.wish, save.pot)
  const { shown: arrived } = useDelay(phase === 'reveal', REVEAL_MS)
  const hint = useIdleHint(phase, save.pot.length, save.guideDone ? HINT_AFTER_MS : FIRST_HINT_AFTER_MS)

  const add = (id: Ingredient, el: HTMLElement) => {
    if (phase !== 'choose') return
    const box = el.getBoundingClientRect()
    const pot = centreOf(potRef.current)
    setFlights((all) => [...all, { key: ++flightKey.current, id, size: box.width, from: centreOf(el), to: { x: pot.x, y: pot.y - 20 } }])
    playPlop(save.pot.length)
    onAdd(id)
  }

  const overPot = (el: HTMLElement) => {
    const pot = potRef.current?.getBoundingClientRect()
    const { x, y } = centreOf(el)
    if (!pot) return false
    return x > pot.left - POT_REACH && x < pot.right + POT_REACH && y > pot.top - POT_REACH && y < pot.bottom + POT_REACH
  }

  // The first drag shows a strawberry; later hints any ingredient that is asked for.
  const hinted = clues[0] ?? shelves[(save.pot.length * 2) % shelves.length]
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
    <div className="screen soup-kitchen" data-phase={phase}>
      <SoupHeader onHome={onHome}>
        <BigButton className="icon" label={S.castle} onClick={onCastle}>
          🏰
        </BigButton>
      </SoupHeader>

      <div className="soup-stage">
        <motion.div
          className="soup-princess"
          animate={served?.granted ? { y: [0, -16, 0], rotate: [0, -5, 5, 0] } : { y: 0, rotate: 0 }}
          transition={served?.granted ? { duration: 0.7, repeat: 5, delay: 1.2 } : { duration: 0.2 }}
        >
          <PrincessArt fingers={phase === 'reveal' ? undefined : save.pot.length} />
        </motion.div>
        <AnimatePresence>
          {(served ? served.wish : save.wish) && <WishBubble key="wish" wish={(served?.wish ?? save.wish)!} served={served} />}
        </AnimatePresence>
        {/* Keyed by the soup, so that every one starts unstirred. */}
        <Pot key={save.totalFriends} ref={potRef} pot={served ? served.friend.ingredients : save.pot} phase={phase} onServe={onServe} />
        {served && <Arrival served={served} />}
      </div>

      <div className="soup-counter">
        <motion.div
          className="soup-shelves"
          initial={false}
          animate={phase === 'choose' ? { y: 0, opacity: 1 } : { y: 60, opacity: 0, transitionEnd: { visibility: 'hidden' } }}
          style={{ visibility: 'visible', pointerEvents: phase === 'choose' ? 'auto' : 'none' }}
          aria-hidden={phase !== 'choose'}
        >
          {SHELF_ORDER.map((shelf) => (
            <div key={shelf} className="soup-shelf">
              {shelves
                .filter((id) => shelfOf(id) === shelf)
                .map((id) => (
                  <ShelfItem key={id} id={id} lock={lock} fresh={fresh.indexOf(id)} clue={clues.includes(id)} overPot={overPot} onAdd={add} />
                ))}
            </div>
          ))}
        </motion.div>
        {arrived && (
          <motion.div className="soup-next-place" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 16 }}>
            <BigButton className="soup-again soup-next" label={S.kitchen} onClick={onNext}>
              <PotArt pot={[]} stirred={0} />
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

/** Shows the hand when nothing has been touched for a while, and hides it at any touch. */
function useIdleHint(phase: string, count: number, ms: number): boolean {
  const [idle, setIdle] = useState(false)
  useEffect(() => {
    let timer = setTimeout(() => setIdle(true), ms)
    const restart = () => {
      setIdle(false)
      clearTimeout(timer)
      timer = setTimeout(() => setIdle(true), HINT_AFTER_MS)
    }
    window.addEventListener('pointerdown', restart, true)
    window.addEventListener('pointerup', restart, true)
    return () => {
      setIdle(false)
      clearTimeout(timer)
      window.removeEventListener('pointerdown', restart, true)
      window.removeEventListener('pointerup', restart, true)
    }
  }, [phase, count, ms])
  return idle
}

interface ItemProps {
  id: Ingredient
  lock: CarryLock
  /** Its turn among the new ingredients, or -1. */
  fresh: number
  clue: boolean
  overPot: (el: HTMLElement) => boolean
  onAdd: (id: Ingredient, el: HTMLElement) => void
}

function ShelfItem({ id, lock, fresh, clue, overPot, onAdd }: ItemProps) {
  const { x, y, handlers } = useCarry({
    lock,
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

interface PotProps {
  ref: RefObject<HTMLButtonElement | null>
  pot: Ingredient[]
  phase: 'choose' | 'stir' | 'reveal'
  onServe: () => void
}

function Pot({ ref, pot, phase, onServe }: PotProps) {
  const [progress, setProgress] = useState(0)
  const done = useRef(0)
  const finger = useRef<{ id: number; x: number; y: number; moved: number } | null>(null)
  const byPointer = useRef(false)

  const stir = (by: number) => {
    if (phase !== 'stir' || done.current >= 1) return
    const before = done.current
    done.current = Math.min(1, before + by)
    setProgress(done.current)
    if (Math.floor(before * 8) !== Math.floor(done.current * 8)) playStir(done.current)
    if (done.current >= 1) onServe()
  }

  const letGo = (e: PointerEvent) => {
    if (finger.current?.id !== e.pointerId) return
    if (finger.current.moved < 12) stir(1 / TAPS_TO_STIR)
    finger.current = null
  }

  return (
    <motion.button
      type="button"
      ref={ref}
      className="soup-pot"
      aria-label={S.pot}
      animate={
        phase === 'reveal'
          ? { scale: 1, y: 0, rotate: [0, -4, 4, -4, 4, 0], transition: { duration: 0.6 } }
          : { scale: phase === 'stir' ? 1.25 : 1, y: phase === 'stir' ? '22%' : 0, rotate: 0 }
      }
      onPointerDown={(e) => {
        byPointer.current = true
        if (finger.current) return
        finger.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 }
        e.currentTarget.setPointerCapture?.(e.pointerId)
      }}
      onPointerMove={(e) => {
        const f = finger.current
        if (f?.id !== e.pointerId) return
        const distance = Math.hypot(e.clientX - f.x, e.clientY - f.y)
        f.x = e.clientX
        f.y = e.clientY
        f.moved += distance
        // One lap: a child's circle, about a third as wide as the pot.
        const lap = Math.PI * (e.currentTarget.getBoundingClientRect().width || 200) * 0.35
        stir(distance / (lap * LAPS_TO_STIR))
      }}
      onPointerUp={letGo}
      onPointerCancel={() => (finger.current = null)}
      onLostPointerCapture={() => (finger.current = null)}
      onClick={() => {
        if (byPointer.current) byPointer.current = false
        else stir(1 / TAPS_TO_STIR)
      }}
    >
      <PotArt pot={phase === 'reveal' ? [] : pot} stirred={progress} />
      {phase === 'stir' && <span className="soup-ladle" style={{ rotate: `${Math.sin(progress * Math.PI * 2 * LAPS_TO_STIR) * 26}deg`, translate: `${Math.cos(progress * Math.PI * 2 * LAPS_TO_STIR) * 34}% 0` }}><LadleArt /></span>}
    </motion.button>
  )
}

function LadleArt() {
  return (
    <svg viewBox="0 0 60 160" aria-hidden="true">
      <path d="M30 14V120" stroke="#e0a13a" strokeWidth={14} strokeLinecap="round" />
      <path d="M30 14V120" stroke="#ffd98a" strokeWidth={8} strokeLinecap="round" />
      <path d="M30 26q-13-18-21-5 0 11 21 23 21-12 21-23-8-13-21 5z" fill="#ff7fac" stroke="#d94f86" strokeWidth={2.5} />
    </svg>
  )
}

/** Steam, a shadow, and out jumps the friend, with what was in the soup beside it. */
function Arrival({ served }: { served: Served }) {
  const { friend, granted } = served
  const { controls, rejoice } = useJoy(friend.species)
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
        initial={{ y: 120, scale: 0.2, filter: 'brightness(0.35)' }}
        animate={{ y: [120, 40, -50, 0], scale: [0.2, 0.6, 1.1, 1], filter: ['brightness(0.35)', 'brightness(0.35)', 'brightness(1)', 'brightness(1)'] }}
        transition={{ duration: 1, delay: 0.3, times: [0, 0.4, 0.75, 1] }}
      >
        <motion.button
          type="button"
          className="soup-arrival-friend"
          aria-label={labelOf(friend.ingredients)}
          onClick={rejoice}
          animate={granted ? { rotate: [0, -8, 8, 0], y: [0, -20, 0] } : { rotate: [0, -3, 3, 0] }}
          transition={{ duration: granted ? 0.7 : 1.8, repeat: granted ? 5 : Infinity, delay: 1.3 }}
        >
          <Friend friend={friend} controls={controls} />
        </motion.button>
      </motion.div>
      <div className="soup-recipe">
        {friend.ingredients.map((id, i) => (
          <motion.span key={i} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', delay: 1.1 + i * 0.12 }}>
            <IngredientArt id={id} />
          </motion.span>
        ))}
      </div>
      {granted &&
        [0, 1, 2, 3, 4, 5, 6].map((i) => (
          <motion.span
            key={i}
            className="soup-heart"
            style={{ left: `${8 + i * 13}%` }}
            initial={{ y: 130, opacity: 0, scale: 0.4 }}
            animate={{ y: -150, opacity: [0, 1, 1, 0], scale: 1 }}
            transition={{ duration: 1.8, delay: 1.1 + (i % 4) * 0.22, repeat: 1 }}
          >
            {i % 2 ? '💗' : '✨'}
          </motion.span>
        ))}
    </div>
  )
}

const labelOf = (ingredients: Ingredient[]) => ingredients.map((i) => INGREDIENT_NAMES[i]).join('・')

function WishBubble({ wish, served }: { wish: Wish; served: Served | null }) {
  const matched = served ? wish.wanted.filter((i) => served.friend.ingredients.includes(i)).map(shelfOf) : []
  return (
    <motion.div
      className="soup-wish"
      role="img"
      aria-label={`${S.wish}：${labelOf(wish.wanted)}`}
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      exit={{ scale: 0 }}
      transition={{ type: 'spring', stiffness: 220, damping: 15 }}
    >
      <FriendArt species={wish.species} look={lookOf(wish.wanted)} glow={matched} />
      <span className="soup-wish-heart">💗</span>
    </motion.div>
  )
}
