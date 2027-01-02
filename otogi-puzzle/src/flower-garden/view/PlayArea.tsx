import { animate, motion, useAnimationControls, useMotionValue } from 'framer-motion'
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { useSwipe } from '../../shared/useSwipe'
import { canBeRescued } from '../rules/board'
import { CELL_COUNT, SIZE } from '../rules/fields'
import { planMove } from '../rules/move'
import type { Cells, Direction, MovePlan, Piece } from '../rules/types'
import { STEP } from './geometry'
import { IconArt } from './IconArt'
import { pictureSrc } from './pictures'
import { PieceView } from './PieceView'
import { RescueEffects, TurnEffects } from './TurnEffects'

export interface ShownTurn {
  key: number
  plan: MovePlan
  /** The piece that came in at the end of the turn. */
  enteredId: number | null
  /** For each flower that opened, whether it is golden. */
  gilded?: boolean[]
  lap?: boolean
  points?: number
  /** Three golden flowers in a row have just brought a butterfly. */
  helperCame?: boolean
}

/** The pieces the butterfly has just taken off the board. */
export interface ShownRescue {
  leaving: { cell: number; piece: Piece }[]
}

interface Props {
  cells: Cells
  target: number
  turn: ShownTurn | null
  rescued?: ShownRescue | null
  swipeEnabled: boolean
  /** Returns false when the swipe did nothing, and the board shakes its head. */
  onSwipe: (dir: Direction) => boolean
  /** When set, tapping a piece chooses it. */
  onPick?: (cell: number) => void
  picked?: number[]
  /** Called with what a finger touched without swiping. */
  onTap?: (touched: Element) => void
  /** Shows a finger drawing this direction over the board. */
  hint?: Direction | null
  /** Nobody can move any more: they all squeeze. */
  stuck?: boolean
  above: ReactNode
  /** Fixed to the upper edge of the board. */
  signs?: ReactNode
  below: ReactNode
  children?: ReactNode
}

/** The whole play screen: the board in the middle, and the full screen as the swipe area. */
export function PlayArea({ cells, target, turn, rescued, swipeEnabled, onSwipe, onPick, picked = [], onTap, hint, stuck = false, above, signs, below, children }: Props) {
  const boardRef = useRef<HTMLDivElement>(null)
  const [unit, setUnit] = useState(80)
  const drag = useMotionValue(0)
  const shake = useAnimationControls()
  const [preview, setPreview] = useState<MovePlan | null>(null)
  // The pieces there when the board opens hop in one after another.
  const [opening] = useState(() => cells.flatMap((piece) => (piece ? [piece.id] : [])))
  // Counts drags, so that settling back after a cancelled one never cuts into the next.
  const dragCount = useRef(0)

  useLayoutEffect(() => {
    const measure = () => {
      const width = boardRef.current?.clientWidth
      if (width) setUnit(width / SIZE)
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [])

  const swipe = useSwipe({
    enabled: swipeEnabled,
    onTap,
    step: () => unit,
    onDrag(dir, progress) {
      dragCount.current++
      if (!dir) {
        drag.jump(0)
        if (preview) setPreview(null)
        return
      }
      if (preview?.dir !== dir) {
        drag.jump(0)
        setPreview(planMove(cells, target, dir))
      }
      drag.jump(progress)
    },
    onSwipe(dir) {
      // The pieces are told to stop following the finger before anything resets it, so they
      // slide on from where they are.
      setPreview(null)
      if (!onSwipe(dir)) {
        const { x, y } = STEP[dir]
        void shake.start({ x: [0, x * 8, x * -5, 0], y: [0, y * 8, y * -5, 0], transition: { duration: 0.25 } })
      }
    },
    onCancel() {
      const count = dragCount.current
      void animate(drag, 0, { duration: 0.12 }).then(() => {
        if (count === dragCount.current) setPreview(null)
      })
    },
  })

  const moving = new Set(preview?.movingIds)
  const meeting = new Set(preview && [...preview.merges.flatMap((m) => [m.moved.id, m.stayed.id]), ...preview.wakes.map((w) => w.piece.id)])

  return (
    <div className={`screen play${stuck ? ' stuck' : ''}`} data-testid="play" style={{ backgroundImage: `url(${pictureSrc('garden')})` }} {...swipe}>
      {above}
      <div className="field">
        {signs}
        <motion.div className="board" animate={shake}>
        <div className="board-inner" ref={boardRef}>
          {Array.from({ length: CELL_COUNT }, (_, i) => (
            <div key={i} className="cell" />
          ))}
          {cells.map(
            (piece, cell) =>
              piece && (
                <PieceView
                  key={piece.id}
                  piece={piece}
                  cell={cell}
                  unit={unit}
                  dragging={preview && moving.has(piece.id) ? preview.dir : null}
                  drag={drag}
                  glowing={meeting.has(piece.id)}
                  picked={picked.includes(cell)}
                  opensAs={opening.indexOf(piece.id)}
                  enterFrom={turn?.enteredId === piece.id ? turn.plan.dir : null}
                />
              ),
          )}
          {turn && <TurnEffects key={turn.key} turnKey={turn.key} plan={turn.plan} gilded={turn.gilded} lap={turn.lap} points={turn.points} helperCame={turn.helperCame} target={target} unit={unit} />}
          {rescued && <RescueEffects leaving={rescued.leaving} unit={unit} />}
          {onPick && (
            <div className="pickers">
              {cells.map((piece, cell) =>
                piece && canBeRescued(piece) ? (
                  <button key={cell} type="button" className="picker" aria-label={`${piece.value}`} aria-pressed={picked.includes(cell)} onClick={() => onPick(cell)} />
                ) : (
                  <span key={cell} />
                ),
              )}
            </div>
          )}
          {hint && (
            <motion.div
              key={hint}
              className="hint-finger"
              initial={{ x: 0, y: 0, opacity: 0 }}
              animate={{ x: STEP[hint].x * unit * 1.5, y: STEP[hint].y * unit * 1.5, opacity: [0, 1, 1, 0] }}
              transition={{ duration: 1.3, repeat: Infinity, repeatDelay: 0.5 }}
            >
              <IconArt icon="hand" />
            </motion.div>
          )}
        </div>
        </motion.div>
      </div>
      {below}
      {children}
    </div>
  )
}
