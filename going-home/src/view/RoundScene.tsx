import { motion, useIsPresent, useReducedMotion } from 'framer-motion'
import { useEffect, useMemo, useRef, useState } from 'react'
import { goodChoices, needsHelp, type Round } from '../rules/rounds'
import type { Tool } from '../rules/tools'
import type { Use } from '../state/session'
import { usePress } from '../lib/usePress'
import { Burst, type BurstAt } from './Burst'
import { actFor, enterAct, leaveAct, returnAct, type Cue } from './motion/acts'
import { layoutOf, widthOf } from './motion/layout'
import { stateAt, type State, type Track } from './motion/track'
import { Photo } from './Photo'
import { Shelf } from './Shelf'
import { play, playMeow, playPhoto } from './sounds'
import { S } from './strings'
import { useIdleHint } from './useIdleHint'
import { useScript } from './useScript'
import { CatArt, Mover, ToolMover, World } from './World'

const IDLE_FIRST_MS = 2000
const IDLE_MS = 8000
const PHOTO_MS = 2000
const NO_SHELF = { x: 180, y: -160 }

interface Props {
  /** As it is when it comes into sight. After that the scene follows the answers of `onUse`. */
  round: Round
  /** The very first round: the hand comes sooner. */
  teaching: boolean
  /** There when the screen opens, instead of sliding in. */
  first: boolean
  onUse: (tool: Tool) => Use | null
  onDone: () => void
}

interface Placed {
  tool: Tool
  /** The place where it is or was used. */
  at: number
  state: State
  front: boolean
}

const last = (track: Track): State => stateAt(track, track.end)

/** What lies behind when the app is opened again in the middle of a round. */
function leftBehind(round: Round, layout: ReturnType<typeof layoutOf>): Placed[] {
  return round.used.map((tool, at) => {
    const act = actFor(layout, at, tool)
    return { tool, at, state: last(act.tool), front: act.front }
  })
}

export function RoundScene({ round: initial, teaching, first, onUse, onDone }: Props) {
  const layout = useMemo(() => layoutOf(initial.places), [initial.places])
  const [round, setRound] = useState(initial)
  const [behind, setBehind] = useState(() => leftBehind(initial, layout))
  const [acting, setActing] = useState<Placed | null>(null)
  const [rest, setRest] = useState(() => (initial.used.length > 0 ? { ...last(enterAct(layout).cat), ...layout.stops[initial.used.length] } : stateAt(enterAct(layout).cat, 0)))
  const [bursts, setBursts] = useState<BurstAt[]>([])
  const [found, setFound] = useState<Tool | null>(null)
  const [meows, setMeows] = useState(0)
  /** The cat is on her way: nothing can be chosen. Also read between two drawings. */
  const busy = useRef(initial.used.length === 0)
  const [away, setAway] = useState(busy.current)
  const cat = useRef<HTMLSpanElement>(null)
  const tool = useRef<HTMLSpanElement>(null)
  const over = useRef<HTMLSpanElement>(null)
  const scene = useRef<HTMLDivElement>(null)
  const present = useIsPresent()
  const calm = useReducedMotion()

  const burst = (picture: BurstAt['picture'], x: number, y: number) => setBursts((all) => [...all.slice(-3), { id: (all.at(-1)?.id ?? 0) + 1, picture, x, y }])
  const onCue = ({ sound }: Cue, { x, y }: State) => {
    play(sound)
    if (sound === 'splash') burst('drop', x, y + 30)
    if (sound === 'shake') burst('drop', x, y + 50)
    if (sound === 'bump') burst('icon-sparkle', x, y + 90)
    if (sound === 'cross') burst('icon-sparkle', x, y + 70)
  }
  const [, setScript] = useScript(cat, tool, over, onCue)

  const free = () => {
    setScript(null)
    busy.current = false
    setAway(false)
  }

  useEffect(() => {
    if (!busy.current) return
    const act = enterAct(layout)
    setScript({
      ...act,
      then: () => {
        setRest(last(act.cat))
        free()
      },
    })
    // Once, when it comes into sight.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!found) return
    const timer = setTimeout(() => setFound(null), PHOTO_MS)
    return () => clearTimeout(timer)
  }, [found])

  /** The slot of a tool in the units of the world. */
  const shelfPoint = (chosen: Tool) => {
    const world = scene.current?.querySelector('.world')?.getBoundingClientRect()
    const slot = scene.current?.querySelector(`[data-tool="${chosen}"]`)?.getBoundingClientRect()
    if (!world?.width || !slot) return NO_SHELF
    const unit = world.width / layout.width
    return { x: (slot.left + slot.width / 2 - world.left) / unit, y: (world.bottom - slot.bottom) / unit }
  }

  const choose = (chosen: Tool) => {
    if (busy.current) return
    const at = round.used.length
    const result = onUse(chosen)
    if (!result) return
    busy.current = true
    setAway(true)
    const act = actFor(layout, at, chosen)
    const shelf = shelfPoint(chosen)
    setActing({ tool: chosen, at, front: act.front, state: stateAt(act.tool, 0, shelf) })
    setScript({
      ...act, shelf,
      then: () => {
        const standing = last(act.cat)
        setRest(standing)
        setActing(null)
        if (result.outcome === 'crossed') {
          setBehind((all) => [...all, { tool: chosen, at, front: act.front, state: last(act.tool) }])
          if (result.found) {
            setFound(chosen)
            playPhoto()
          }
          if (result.save.round) {
            setRound(result.save.round)
            free()
          } else {
            // Time to look at the photo.
            setScript({ ...leaveAct(layout, result.found ? 1.2 : 0), then: onDone })
          }
        } else if (result.outcome === 'returned') {
          goBack(result)
        } else {
          if (result.save.round) setRound(result.save.round)
          free()
        }
      },
    })
  }

  const goBack = (result: Use) => {
    const [kept] = behind
    const act = returnAct(layout, kept.tool)
    const shelf = shelfPoint(kept.tool)
    setBehind([])
    setActing({ ...kept, state: stateAt(act.tool, 0, shelf) })
    setScript({
      ...act, shelf,
      then: () => {
        setRest(last(act.cat))
        setActing(null)
        if (result.save.round) setRound(result.save.round)
        free()
      },
    })
  }

  const guide = useIdleHint(`${round.used.length}-${away}`, teaching ? IDLE_FIRST_MS : IDLE_MS, IDLE_MS) && !away
  const meow = usePress(() => {
    playMeow()
    if (!busy.current) setMeows((n) => n + 1)
  })

  return (
    <motion.div
      className={`round${present ? '' : ' gone-by'}`} ref={scene} aria-hidden={!present}
      initial={calm || first ? false : { x: '100%' }} animate={{ x: 0 }} exit={calm ? { opacity: 0 } : { x: '-100%' }} transition={{ duration: 0.7, ease: 'easeInOut' }}
    >
      <div className="stage">
        <World layout={layout}>
          {layout.zones.length > 1 &&
            layout.zones.map(({ left, right, from, to }, i) => (
              <span key={i} className={`glow nr${i + 1}`} style={{ left: `calc(var(--u) * ${(left + right) / 2})`, bottom: `calc(var(--u) * ${(from + to) / 2})` }} />
            ))}
          {behind.map(({ tool: used, at, state, front }) => (
            <ToolMover key={used} tool={used} zone={widthOf(layout, at)} state={state} front={front} />
          ))}
          {acting && <ToolMover key={`now-${acting.tool}`} tool={acting.tool} zone={widthOf(layout, acting.at)} state={acting.state} front={acting.front} element={tool} over={over} />}
          <Mover className="cat" state={rest} element={cat}>
            <motion.span className="leap" key={meows} animate={meows > 0 ? { y: [0, '-22%', 0] } : undefined} transition={{ duration: 0.4 }}>
              <CatArt />
            </motion.span>
            {present && <button type="button" className="cat-touch" aria-label={S.cat} {...meow} />}
          </Mover>
          {bursts.map((each) => (
            <Burst key={each.id} {...each} />
          ))}
        </World>
        {found && (
          <motion.span
            key={found} className="new-photo" initial={{ opacity: 0, scale: 0.4, rotate: -12 }} animate={{ opacity: [0, 1, 1, 0], scale: [0.4, 1.06, 1, 0.5], rotate: [-12, 3, 0, 8], y: ['0%', '0%', '0%', '-60%'] }}
            transition={{ duration: PHOTO_MS / 1000, times: [0, 0.18, 0.8, 1] }}
          >
            <Photo place={initial.places[behind.find(({ tool: used }) => used === found)?.at ?? 0]} tool={found} />
          </motion.span>
        )}
      </div>
      {present && (
        <Shelf
          tools={initial.shelf} away={[...behind.map((each) => each.tool), ...(acting ? [acting.tool] : [])]} busy={away}
          hints={!away && needsHelp(round) ? goodChoices(round) : []} guide={guide} onChoose={choose}
        />
      )}
    </motion.div>
  )
}
