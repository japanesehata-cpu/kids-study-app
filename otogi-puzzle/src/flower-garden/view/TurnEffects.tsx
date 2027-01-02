import { motion, useReducedMotion } from 'framer-motion'
import { SIZE } from '../rules/fields'
import { flowersOf } from '../rules/move'
import type { Merge, MovePlan, Piece } from '../rules/types'
import { FlowerArt } from './FlowerArt'
import { ButterflyArt, PieceArt } from './PieceArt'
import { cocoSpot, column, row } from './geometry'
import { S } from './strings'

interface Props {
  /** Changes every turn; also picks the words of praise. */
  turnKey: number
  plan: MovePlan
  target: number
  unit: number
  gilded?: boolean[]
  lap?: boolean
  /** What the flowers of this turn are worth; nothing is said about it when it is not given. */
  points?: number
  helperCame?: boolean
}

/** The flower next door opens first; a sleeping bud follows it. */
const WAKE_DELAY = 0.2

/** What is left to see of a finished turn: the board already shows the result, so none of
 * this can hold up the next swipe. Everything ends invisible and is replaced next turn. */
export function TurnEffects({ turnKey, plan, target, unit, gilded = [], lap = false, points, helperCame = false }: Props) {
  const place = (cell: number) => ({ x: column(cell) * unit, y: row(cell) * unit })
  const blooms = plan.merges.filter((m) => m.kind === 'bloom')
  const many = flowersOf(plan) > 1
  const golden = gilded.includes(true)
  const reducedMotion = useReducedMotion()
  return (
    <div className="effects" aria-hidden="true">
      {plan.merges.map((merge) => (
        <div key={merge.at}>
          <Leaving merge={merge} unit={unit} place={place} />
          {merge.kind === 'merge' && <Burst {...place(merge.at)} unit={unit} count={5} reach={0.75} shape="heart" />}
          {merge.kind === 'bloom' && <Bloom {...place(merge.at)} unit={unit} target={target} rainbow={many} golden={gilded[0] === true} />}
          {merge.kind === 'double' && <Burst {...place(merge.at)} unit={unit} count={8} reach={1} shape="petal" />}
          {merge.kind === 'eat' && <FlyAway {...place(merge.at)} unit={unit} />}
        </div>
      ))}
      {plan.wakes.map(({ cell, piece }) => (
        <div key={cell}>
          <motion.div className="effect" style={{ width: unit, height: unit, ...place(cell) }} initial={{ opacity: 1 }} animate={{ scale: [1, 1.15, 1.15], opacity: [1, 1, 0] }} transition={{ duration: 0.4 }}>
            <PieceArt piece={piece} />
          </motion.div>
          <Bloom {...place(cell)} unit={unit} target={target} rainbow golden={gilded.at(-1) === true} delay={WAKE_DELAY} />
        </div>
      ))}
      {blooms.length > 0 && (
        <Praise
          text={helperCame ? S.helperCame : many ? S.bigPraise : golden ? S.goldenPraise : S.praise[turnKey % S.praise.length]}
          cell={blooms[0].at}
          unit={unit}
          big={many && !helperCame}
          golden={golden}
          long={helperCame}
          points={points}
        />
      )}
      {lap && !reducedMotion && <StarLap unit={unit} />}
    </div>
  )
}

/** The two chosen pieces going for their walk, each held by a butterfly. */
export function RescueEffects({ leaving, unit }: { leaving: { cell: number; piece: Piece }[]; unit: number }) {
  return (
    <div className="effects" aria-hidden="true">
      {leaving.map(({ cell, piece }, i) => (
        <CarriedOff key={cell} piece={piece} x={column(cell) * unit} y={row(cell) * unit} unit={unit} side={i % 2 ? 1 : -1} />
      ))}
    </div>
  )
}

/** A butterfly lands on a piece and flies away with it. */
export function CarriedOff({ piece, x, y, unit, side, delay = 0 }: Spot & { piece: Pick<Piece, 'kind' | 'value'>; side: 1 | -1; delay?: number }) {
  return (
    <motion.div
      className="effect"
      style={{ width: unit, height: unit }}
      initial={{ x, y, opacity: 1 }}
      animate={{ x: [x, x, x + side * unit * 0.5], y: [y, y - unit * 0.12, y - unit * 1.7], rotate: [0, side * -6, side * 10], opacity: [1, 1, 0] }}
      transition={{ duration: 1.3, times: [0, 0.35, 1], delay, ease: 'easeIn' }}
    >
      <motion.div className="carried" animate={{ scale: [1, 0.8] }} transition={{ duration: 0.4, delay }}>
        <PieceArt piece={piece} />
      </motion.div>
      <motion.div className="carrier" initial={{ y: -unit * 0.7, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.35, delay }}>
        <ButterflyArt />
      </motion.div>
    </motion.div>
  )
}

interface Spot {
  x: number
  y: number
  unit: number
}

/** The two that met: one fades where it stood; before a bloom the other slides in first,
 * since no piece is left on the board to do it. */
function Leaving({ merge, unit, place }: { merge: Merge; unit: number; place: (cell: number) => { x: number; y: number } }) {
  const size = { width: unit, height: unit }
  return (
    <>
      <motion.div className="effect" style={{ ...size, ...place(merge.at) }} initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ duration: 0.14, delay: 0.06 }}>
        <PieceArt piece={merge.stayed} />
      </motion.div>
      {merge.kind === 'bloom' && (
        <motion.div className="effect" style={size} initial={{ ...place(merge.from), opacity: 1 }} animate={{ ...place(merge.at), opacity: 0 }} transition={{ duration: 0.18 }}>
          <PieceArt piece={merge.moved} />
        </motion.div>
      )}
    </>
  )
}

function Bloom({ x, y, unit, target, rainbow, golden, delay: wait = 0 }: Spot & { target: number; rainbow: boolean; golden: boolean; delay?: number }) {
  const size = { width: unit, height: unit }
  const coco = cocoSpot()
  // An ordinary flower floats up to the row of buds, a golden one goes to ココ.
  const end = golden ? { x: coco.x * unit, y: coco.y * unit, scale: 0.35, opacity: 0.6 } : { x, y: y - unit * 0.6, scale: 0.7, opacity: 0 }
  return (
    <>
      {(rainbow ? [0, 0.12, 0.24] : [0, 0.14]).map((delay) => (
        <motion.div
          key={delay}
          className={`effect ring${rainbow ? ' rainbow' : golden ? ' golden' : ''}`}
          style={{ ...size, x, y }}
          initial={{ scale: 0.2, opacity: 0.9 }}
          animate={{ scale: 2.3, opacity: 0 }}
          transition={{ duration: 0.7, delay: wait + 0.1 + delay, ease: 'easeOut' }}
        />
      ))}
      <motion.div
        className="effect"
        style={size}
        initial={{ x, y, scale: 0, rotate: -90, opacity: 1 }}
        animate={{ x: [x, x, x, end.x], y: [y, y, y, end.y], scale: [0, 1.6, 1.4, end.scale], rotate: [-90, 12, 0, 0], opacity: [1, 1, 1, end.opacity], transitionEnd: { opacity: 0 } }}
        transition={{ duration: 1.25, times: [0, 0.28, 0.7, 1], delay: wait + 0.08 }}
      >
        <FlowerArt petals={target} golden={golden} />
      </motion.div>
      <Burst x={x} y={y} unit={unit} count={12} reach={1.5} shape={golden ? 'star' : 'petal'} />
    </>
  )
}

/** Little shapes flying outwards from the middle of a cell. */
function Burst({ x, y, unit, count, reach, shape }: Spot & { count: number; reach: number; shape: 'heart' | 'petal' | 'star' }) {
  const centre = { x: x + unit / 2 - 8, y: y + unit / 2 - 8 }
  return (
    <>
      {Array.from({ length: count }, (_, i) => {
        const angle = ((i + 0.25) / count) * Math.PI * 2
        const far = reach * unit * (i % 2 ? 0.72 : 1)
        return (
          <motion.div
            key={i}
            className={`effect ${shape}${shape === 'star' ? '' : ` c${i % 4}`}`}
            initial={{ ...centre, scale: 0, opacity: 1 }}
            animate={{ x: centre.x + Math.cos(angle) * far, y: centre.y + Math.sin(angle) * far + unit * 0.2, scale: [0, 1.1, 0.7], rotate: shape === 'heart' ? 0 : 220, opacity: [1, 1, 0] }}
            transition={{ duration: shape === 'heart' ? 0.55 : 1, delay: shape === 'heart' ? 0.08 : 0.2, ease: 'easeOut' }}
          />
        )
      })}
    </>
  )
}

/** Stars chasing each other once around the board. */
function StarLap({ unit }: { unit: number }) {
  const [start, end] = [-10, SIZE * unit - 14]
  return Array.from({ length: 6 }, (_, i) => (
    <motion.div
      key={i}
      className="effect star"
      initial={{ x: start, y: start, opacity: 0 }}
      animate={{ x: [start, end, end, start, start], y: [start, start, end, end, start], scale: 1.6 - i * 0.2, rotate: 360, opacity: [0, 1, 1, 1, 0] }}
      transition={{ duration: 1.1, delay: 0.3 + i * 0.05, ease: 'linear' }}
    />
  ))
}

function FlyAway({ x, y, unit }: Spot) {
  return (
    <motion.div
      className="effect"
      style={{ width: unit, height: unit }}
      initial={{ x, y, scale: 0, opacity: 1 }}
      animate={{ x: x + unit * 0.6, y: y - unit * 1.4, scale: [0, 0.9, 0.8], rotate: [0, -12, 12, 0], opacity: [1, 1, 0] }}
      transition={{ duration: 1.1, delay: 0.3 }}
    >
      <ButterflyArt />
    </motion.div>
  )
}

interface PraiseProps {
  text: string
  cell: number
  unit: number
  big: boolean
  golden: boolean
  /** Too many words for a place of their own over the flower. */
  long: boolean
  points?: number
}

function Praise({ text, cell, unit, big, golden, long, points }: PraiseProps) {
  // Kept inside the board: centred over the flower's column, but never beyond the edges.
  const centre = long ? unit * 2 : Math.min(Math.max((column(cell) + 0.5) * unit, unit * 1.35), unit * 2.65)
  const top = Math.max(row(cell) * unit - unit * 0.35, 0)
  return (
    <motion.div
      className={`effect praise${big ? ' big' : ''}${golden ? ' golden' : ''}${long ? ' long' : ''}`}
      style={{ width: unit * 2.4, x: centre - unit * 1.2 }}
      initial={{ y: top + unit * 0.4, scale: 0, opacity: 1 }}
      animate={{ y: [top + unit * 0.4, top, top, top - unit * 0.3], scale: [0, 1.2, 1, 1], opacity: [1, 1, 1, 0] }}
      transition={{ duration: 1.3, times: [0, 0.25, 0.75, 1], delay: 0.15 }}
    >
      {text}
      {points !== undefined && <b>+{points}</b>}
    </motion.div>
  )
}
