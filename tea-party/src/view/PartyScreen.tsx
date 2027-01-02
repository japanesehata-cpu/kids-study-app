import { AnimatePresence, motion, useAnimationControls } from 'framer-motion'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { BigButton } from '../lib/BigButton'
import { usePress } from '../lib/usePress'
import { isServed, type Verdict } from '../rules/bell'
import { PARTY_SIZE, type Order } from '../rules/orders'
import { PLATE_MAX, availableTreats, countOf, treatsIn, type Counts, type Treat } from '../rules/treats'
import type { Save } from '../state/save'
import type { Served } from '../state/session'
import { HandArt, PlateArt, PrincessArt, TreatArt } from './art'
import { Carried } from './Carried'
import { Confetti } from './Confetti'
import { centreOf, isOver } from './geometry'
import { GuestArt } from './GuestArt'
import { GuideHand, type Gesture } from './GuideHand'
import { IconArt } from './IconArt'
import { PartyHeader } from './PartyHeader'
import { Room } from './Room'
import { playBell, playBoing, playEat, playGiggle, playNewcomer, playNotYet, playPlace, playTakeOff, playTransformation, playWonder } from './sounds'
import { S, TREAT_NAMES } from './strings'
import { Transformation } from './Transformation'
import { createTouches, type Touches } from './useCarry'
import { useDelay } from './useDelay'
import { HINT_AFTER_MS, useIdleHint } from './useIdleHint'
import { Visitor } from './Visitor'
import { sayCount } from './voice'

/** The transformation has been seen; before this, one more ring would skip it. */
const NEXT_AFTER_MS = 2100
/** For a guest to come in, and for a bell to be answered. */
const FIRST_HINT_AFTER_MS = 1600
const BELL_REST_MS = 900
const SWAY_MS = 1800
const MOUTHFUL_S = 0.12
/** Slow enough to count along. */
const COUNT_FROM_MS = 600
const COUNT_EVERY_MS = 650

interface Props {
  save: Save
  served: Served | null
  onAdd: (treat: Treat) => void
  onRemove: (index: number) => void
  onGive: (to: 0 | 1) => void
  onTake: (from: 0 | 1, toOther: boolean) => void
  onRing: () => Served | null
  onNext: () => void
  onHome: () => void
}

interface Point {
  x: number
  y: number
}
/** A treat on its way from a plate to a mouth. */
interface Bite {
  treat: Treat
  from: Point
  to: Point
  delay: number
}
interface Meal {
  key: number
  bites: Bite[]
}
/** What the bell has told about a plate with too much on it. It holds only for that plate:
 * once a treat comes or goes, it is again for the child to decide (docs/functional-design.md 3.3). */
interface TooMany {
  plate: Treat[]
  spare: number[]
  /** Places of what the guest wants, in the order they are counted. */
  counted: number[]
  /** That many have been counted; one more, and the spare ones move. */
  step: number
}

const plateAt = (i: number) => document.querySelector(`[data-plate="${i}"]`)
const guestAt = (i: number) => document.querySelector(`[data-guest="${i}"]`)

export function PartyScreen({ save, served, onAdd, onRemove, onGive, onTake, onRing, onNext, onHome }: Props) {
  const [touches] = useState(createTouches)
  const [meal, setMeal] = useState<Meal | null>(null)
  const [sway, setSway] = useState<Verdict['sway'] | 'tray' | null>(null)
  const [told, setTold] = useState<TooMany | null>(null)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const rangAt = useRef(-Infinity)
  const wonder = useAnimationControls()
  const order = served?.order ?? save.order!
  const { kind, guests } = order
  const { plates, pile } = save.table
  const twins = kind === 'twins'
  const [plate] = plates
  const seated = served ? save.welcomed - 1 : save.welcomed
  const party = save.cake?.guests ?? save.party
  const tooMany = told?.plate === plate ? told : null
  const spareMoves = tooMany !== null && tooMany.step > tooMany.counted.length

  useEffect(() => playNewcomer(guests[0]), [seated, guests])
  const stopTelling = () => timers.current.forEach(clearTimeout)
  useEffect(() => stopTelling, [])
  const arrived = useDelay(served !== null, NEXT_AFTER_MS)

  const add = (treat: Treat) => {
    if (served) return false
    if (plate.length >= PLATE_MAX) {
      playBoing()
      return false
    }
    stopTelling()
    const count = countOf(plate, treat) + 1
    playPlace(count)
    sayCount(count)
    onAdd(treat)
    return true
  }
  const remove = (index: number) => {
    stopTelling()
    playTakeOff()
    sayCount(countOf(plate, plate[index]) - 1)
    onRemove(index)
  }
  const give = (to: 0 | 1) => {
    if (served || pile === 0) return
    playPlace(plates[to].length + 1)
    sayCount(plates[to].length + 1)
    onGive(to)
  }
  const take = (from: 0 | 1, toOther: boolean) => {
    playTakeOff()
    const receiver = plates[from === 0 ? 1 : 0].length + 1
    sayCount(toOther ? receiver : plates[from].length - 1)
    onTake(from, toOther)
  }

  /** Counts aloud as far as the guest wants; then the guest shakes its head, and what is too
   * much moves. A copycat is about comparing, so nothing is counted. */
  const tellTooMany = (spare: number[]) => {
    setSway(null)
    const counted = kind === 'copycat' ? [] : treatsIn(order.wants).flatMap((treat) => plate.flatMap((t, i) => (t === treat && !spare.includes(i) ? [i] : [])))
    setTold({ plate, spare, counted, step: 0 })
    timers.current = [...counted, -1].map((place, i) =>
      setTimeout(() => {
        setTold((now) => now && { ...now, step: i + 1 })
        if (place >= 0) {
          sayCount(countOf(plate.slice(0, place), plate[place]) + 1)
          return
        }
        playNotYet()
        void wonder.start({ x: [0, -14, 14, -14, 14, 0], rotate: [0, -3, 3, -3, 3, 0], transition: { duration: 1.1 } })
      }, COUNT_FROM_MS + i * COUNT_EVERY_MS),
    )
  }

  const ring = () => {
    if (served || performance.now() - rangAt.current < BELL_REST_MS) return
    rangAt.current = performance.now()
    // Where everything lies has to be known before the plates are cleared.
    const spots = new Map(plates.flatMap((p, side) => p.map((_, i) => [`${side}-${i}`, centreOf(document.querySelector(`[data-on="${side}-${i}"]`))] as const)))
    const mouths = [0, 1].map((i) => centreOf(guestAt(i)))
    const result = onRing()
    if (!result) return
    playBell()
    const { verdict } = result

    stopTelling()
    if (verdict.kind === 'more') {
      tellTooMany(verdict.spare)
      return
    }
    let mouthful = 0
    const eats = isServed(verdict) || verdict.kind === 'fewer'
    const bites = !eats ? [] : plates.flatMap((p, side) =>
      p.map((treat, i): Bite => ({ treat, from: spots.get(`${side}-${i}`)!, to: mouths[side], delay: 0.25 + mouthful++ * MOUTHFUL_S })),
    )
    setMeal({ key: rangAt.current, bites })
    playEat(mouthful)

    if (isServed(verdict)) {
      playTransformation(guests[0])
      return
    }
    playWonder(0.4 + mouthful * MOUTHFUL_S)
    void wonder.start({ rotate: [0, -9, -9, 7, 0], transition: { duration: 1.2, delay: 0.3 + mouthful * MOUTHFUL_S } })
    setSway(verdict.kind === 'empty' ? 'tray' : (verdict.sway ?? null))
    timers.current = [setTimeout(() => setSway(null), SWAY_MS)]
  }

  // Before the bell, nothing here may depend on whether the number is right
  // (docs/functional-design.md 3.5). After it, the hand may point at what has been told.
  const empty = plates.every((p) => p.length === 0)
  const hint = useIdleHint(`${seated}-${plates[0].length}-${plates[1].length}-${arrived}-${spareMoves}`, save.welcomed === 0 ? FIRST_HINT_AFTER_MS : HINT_AFTER_MS)
  const gesture: Gesture | null = !hint
    ? null
    : served
      ? arrived ? { kind: 'tap', at: '.party-next' } : null
      : empty
        ? { kind: 'carry', from: twins ? '[data-pile]' : `[data-treat="${treatsIn(order.wants)[0]}"]`, to: '[data-plate="0"]' }
        : { kind: 'tap', at: spareMoves ? `[data-on="0-${tooMany.spare.at(-1)}"]` : '.party-bell' }

  const effects: Counts | null = served ? effectsOf(order) : null
  const swaying = (place: string) => (sway && sway !== 'tray' && sway.place === place ? sway.count : 0)
  const both = guests.length === 2

  return (
    <div className="screen party" data-order={kind} data-served={served !== null}>
      <PartyHeader onHome={onHome}>
        <span className="party-seats">
          {Array.from({ length: PARTY_SIZE }, (_, i) => (
            <span key={i} className="party-seat">
              {party[i] && <GuestArt guest={party[i]} />}
            </span>
          ))}
        </span>
      </PartyHeader>

      <div className="party-scene" data-both={both}>
        <Room className="party-room" />
        {!both && <Princess joy={served !== null} />}
        <AnimatePresence mode="popLayout">
          <motion.div
            key={seated}
            className="party-guests"
            initial={{ x: '110%' }}
            animate={{ x: 0, y: [0, -26, 0, -20, 0] }}
            exit={{ x: '-130%', transition: { duration: 0.35 } }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
          >
            {guests.map((guest, i) => (
              <motion.span key={i} className="party-guest" data-guest={i} animate={i === 0 || twins ? wonder : undefined}>
                <Transformation effects={effects}>
                  <Visitor guest={guest} onTouch={twins && !served ? () => give(i as 0 | 1) : undefined} />
                </Transformation>
              </motion.span>
            ))}
          </motion.div>
        </AnimatePresence>
        {!served && !twins && <Wish key={`wish-${seated}`} order={order} waving={tooMany !== null} />}
        {served && <FlowerMark />}

        <div className="party-table">
          <Plate side={0}>
            {plate.map((treat, i) => (
              <OnPlate
                key={i}
                id={`0-${i}`}
                treat={treat}
                label={S.onPlate(TREAT_NAMES[treat])}
                touches={touches}
                sway={swaying('plate0') > 0}
                spare={spareMoves && tooMany.spare.includes(i)}
                lit={tooMany !== null && tooMany.counted.slice(0, tooMany.step).includes(i)}
                onTap={() => (twins ? take(0, false) : remove(i))}
                onDrop={(el) => {
                  if (isOver(el, plateAt(0), 0)) return false
                  if (twins) take(0, isOver(el, plateAt(1)) || isOver(el, guestAt(1)))
                  else remove(i)
                  return true
                }}
              />
            ))}
          </Plate>
          {both && (
            <Plate side={1}>
              {(twins ? plates[1] : served ? [] : neighbours(order)).map((treat, i, all) =>
                twins ? (
                  <OnPlate
                    key={i}
                    id={`1-${i}`}
                    treat={treat}
                    label={S.onPlate(TREAT_NAMES[treat])}
                    touches={touches}
                    sway={swaying('plate1') > 0}
                    onTap={() => take(1, false)}
                    onDrop={(el) => {
                      if (isOver(el, plateAt(1), 0)) return false
                      take(1, isOver(el, plateAt(0)) || isOver(el, guestAt(0)))
                      return true
                    }}
                  />
                ) : (
                  <span key={i} className={`on-plate${i >= all.length - swaying('neighbour') ? ' sway' : ''}`}>
                    <TreatArt treat={treat} />
                  </span>
                ),
              )}
            </Plate>
          )}
          <Bell onRing={ring} hidden={served !== null} />
        </div>
      </div>

      <div className="party-tray-place">
        {served ? (
          arrived && (
            <motion.div className="party-next-place" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 16 }}>
              <BigButton className="icon party-next" label={S.next} onClick={onNext}>
                <IconArt icon="arrow" />
              </BigButton>
            </motion.div>
          )
        ) : twins ? (
          <div className="party-pile">
            <PlateArt />
            {Array.from({ length: pile }, (_, i) => {
              const [treat] = treatsIn(order.wants)
              return (
                <Carried
                  key={i}
                  touches={touches}
                  className={`party-treat${swaying('pile') ? ' sway' : ''}`}
                  label={S.onPile(TREAT_NAMES[treat])}
                  data={{ 'data-pile': i }}
                  onTap={() => give(save.table.last)}
                  onDrop={(el) => {
                    const to = [0, 1].find((side) => isOver(el, plateAt(side)) || isOver(el, guestAt(side)))
                    if (to === undefined) return false
                    give(to as 0 | 1)
                    return true
                  }}
                >
                  <TreatArt treat={treat} />
                </Carried>
              )
            })}
          </div>
        ) : (
          <div className="party-tray">
            {availableTreats(save.welcomed).map((treat) => (
              <Carried
                key={treat}
                touches={touches}
                className={`party-treat${sway === 'tray' && order.wants[treat] ? ' sway' : ''}`}
                label={TREAT_NAMES[treat]}
                data={{ 'data-treat': treat }}
                onTap={() => add(treat)}
                onDrop={(el) => (isOver(el, plateAt(0)) || isOver(el, guestAt(0), 0)) && add(treat)}
              >
                <TreatArt treat={treat} />
              </Carried>
            ))}
          </div>
        )}
      </div>

      {meal && <MealShow key={meal.key} meal={meal} />}
      {served && <Confetti delay={1} />}
      {gesture && <GuideHand key={JSON.stringify(gesture)} gesture={gesture} />}
    </div>
  )
}

/** Twins and a copycat eat the same as the one beside them. */
function effectsOf({ kind, asked }: Order): Counts {
  if (kind !== 'twins') return asked
  return Object.fromEntries(treatsIn(asked).map((t) => [t, (asked[t] ?? 0) / 2]))
}

const neighbours = ({ wants }: Order): Treat[] => treatsIn(wants).flatMap((t) => Array.from({ length: wants[t] ?? 0 }, () => t))

function Princess({ joy }: { joy: boolean }) {
  const controls = useAnimationControls()
  const press = usePress(() => {
    playGiggle()
    void controls.start({ y: [0, -14, 0, -8, 0], rotate: [0, -4, 4, -2, 0], transition: { duration: 0.6 } })
  })
  return (
    <button type="button" className="plain-button party-princess" aria-label={S.princess} {...press}>
      <motion.span className="party-princess-body" animate={controls}>
        <PrincessArt joy={joy} />
      </motion.span>
    </button>
  )
}

/** What the guest would like: a treat, and as many fingers. A copycat shows only the treat. */
function Wish({ order, waving }: { order: Order; waving: boolean }) {
  const { kind, wants } = order
  const treats = treatsIn(wants)
  const label = `${S.wish}：${treats.map((t) => `${TREAT_NAMES[t]}${kind === 'copycat' ? '' : ` ${wants[t]}`}`).join('・')}`
  return (
    <motion.div className="party-wish" data-kind={kind} role="img" aria-label={label} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 15, delay: 0.7 }}>
      {treats.map((treat) => (
        <span key={treat} className="party-wish-row">
          <span className="party-wish-treat">
            <TreatArt treat={treat} />
          </span>
          {kind !== 'copycat' && (
            <motion.span key={wants[treat]} className={`party-wish-hand${waving ? ' waving' : ''}`} initial={{ scale: 0.4 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 13 }}>
              <HandArt count={wants[treat] ?? 0} />
            </motion.span>
          )}
        </span>
      ))}
    </motion.div>
  )
}

function Plate({ side, children }: { side: 0 | 1; children: ReactNode }) {
  return (
    <div className="party-plate" data-plate={side}>
      <PlateArt />
      <div className="party-plate-treats">{children}</div>
    </div>
  )
}

interface OnPlateProps {
  id: string
  treat: Treat
  label: string
  touches: Touches
  sway: boolean
  /** Counted by the guest just now. */
  lit?: boolean
  /** Too much, or not asked for. */
  spare?: boolean
  onTap: () => void
  onDrop: (el: HTMLElement) => boolean
}

function OnPlate({ id, treat, label, touches, sway, lit = false, spare = false, onTap, onDrop }: OnPlateProps) {
  return (
    <motion.span className="on-plate" initial={{ y: 70, scale: 0.5 }} animate={{ y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 420, damping: 20 }}>
      <Carried touches={touches} slack={18} className={`on-plate-treat${sway ? ' sway' : ''}${lit ? ' lit' : ''}${spare ? ' spare' : ''}`} label={label} data={{ 'data-on': id }} onTap={onTap} onDrop={onDrop}>
        <TreatArt treat={treat} />
      </Carried>
    </motion.span>
  )
}

export function Bell({ onRing, hidden = false }: { onRing: () => void; hidden?: boolean }) {
  const controls = useAnimationControls()
  const press = usePress(() => {
    void controls.start({ rotate: [0, -18, 16, -12, 8, 0], transition: { duration: 0.6 } })
    onRing()
  })
  return (
    <button type="button" className={`plain-button party-bell${hidden ? ' gone' : ''}`} aria-label={S.bell} {...press}>
      <motion.span className="party-bell-body" animate={controls}>
        <IconArt icon="bell" />
      </motion.span>
    </button>
  )
}

/** The treats fly into the mouth, one by one. */
function MealShow({ meal: { bites } }: { meal: Meal }) {
  return (
    <div className="meal" aria-hidden="true">
      {bites.map(({ treat, from, to, delay }, i) => (
        <motion.span
          key={i}
          className="meal-treat"
          initial={{ x: from.x, y: from.y, scale: 1, opacity: 1 }}
          animate={{ x: to.x, y: [from.y, to.y - 30, to.y + 10], scale: [1, 1, 0.2], opacity: [1, 1, 0] }}
          transition={{ duration: 0.32, delay }}
        >
          <TreatArt treat={treat} />
        </motion.span>
      ))}
    </div>
  )
}

const PETALS = Array.from({ length: 8 }, (_, i) => {
  const at = (turn: number) => `${(60 + 38 * Math.cos(turn)).toFixed(1)} ${(60 + 38 * Math.sin(turn)).toFixed(1)}`
  const turn = (i * Math.PI) / 4
  return `${i === 0 ? `M${at(turn)}` : ''}A15 15 0 0 1 ${at(turn + Math.PI / 4)}`
}).join('')
const SPIRAL = 'M60 60c4-7 13-2 11 6-3 11-21 11-25-2-4-16 13-28 28-21 16 8 18 29 5 39-8 6-18 8-27 5'

/** The flower that a teacher draws beside a right answer; it comes for nothing else. */
function FlowerMark() {
  const draw = { initial: { pathLength: 0, opacity: 0 }, animate: { pathLength: 1, opacity: 1 } }
  return (
    <motion.svg className="flower-mark" viewBox="0 0 120 120" role="img" aria-label={S.right} initial={{ rotate: -10 }} animate={{ scale: [1, 1, 1.15, 1] }} transition={{ duration: 0.5, delay: 2 }}>
      {/* The paper comes with the first stroke, and not as a blank before it. */}
      <motion.circle cx={60} cy={60} r={56} fill="#fff" initial={{ opacity: 0 }} animate={{ opacity: 0.85 }} transition={{ duration: 0.25, delay: 0.95 }} />
      <g fill="none" stroke="#f0608f" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round">
        <motion.path d={SPIRAL} {...draw} transition={{ duration: 0.6, delay: 1 }} />
        <motion.path d={PETALS} {...draw} transition={{ duration: 0.6, delay: 1.5 }} />
      </g>
    </motion.svg>
  )
}
