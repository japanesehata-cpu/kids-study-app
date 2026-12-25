import { animate, motion, useMotionValue, useMotionValueEvent, type MotionValue } from 'framer-motion'
import { useEffect, useRef } from 'react'
import type { Direction, Piece } from '../rules/types'
import { STEP, column, row } from './geometry'
import { PieceArt } from './PieceArt'

interface Props {
  piece: Piece
  cell: number
  /** Pixels per cell. */
  unit: number
  /** Set while the finger previews a move that takes this piece along. */
  dragging: Direction | null
  drag: MotionValue<number>
  glowing: boolean
  picked: boolean
  /** Its turn among the pieces that hop in when the board opens; -1 if it came later. */
  opensAs: number
  /** The direction of the turn that brought this piece in. */
  enterFrom: Direction | null
}

/** One piece on the board. Its place on screen is driven by hand so that when the finger
 * lets go, the slide carries on from wherever the finger had brought it. */
export function PieceView({ piece, cell, unit, dragging, drag, glowing, picked, opensAs, enterFrom }: Props) {
  const homeX = column(cell) * unit
  const homeY = row(cell) * unit
  const enter = enterFrom ? STEP[enterFrom] : { x: 0, y: 0 }
  const x = useMotionValue(homeX - enter.x * unit)
  const y = useMotionValue(homeY - enter.y * unit)
  const lastUnit = useRef(unit)

  useEffect(() => {
    if (lastUnit.current !== unit) {
      // The screen changed size: be there, don't travel there.
      lastUnit.current = unit
      x.jump(homeX)
      y.jump(homeY)
      return
    }
    const options = { type: 'tween', duration: 0.16, ease: 'easeOut' } as const
    const slides = [animate(x, homeX, options), animate(y, homeY, options)]
    return () => slides.forEach((s) => s.stop())
  }, [homeX, homeY, unit, x, y])

  useMotionValueEvent(drag, 'change', (progress) => {
    if (!dragging) return
    x.jump(homeX + STEP[dragging].x * progress * unit)
    y.jump(homeY + STEP[dragging].y * progress * unit)
  })

  return (
    <motion.div
      className="piece"
      data-cell={cell}
      style={{ x, y, width: unit, height: unit }}
      initial={opensAs < 0 ? false : { scale: 0 }}
      animate={{ scale: 1 }}
      transition={{ delay: opensAs * 0.045, type: 'spring', duration: 0.3, bounce: 0.5 }}
    >
      <motion.div
        // Remounting on a new value is what plays the "became something new" bounce.
        key={`${piece.kind}${piece.value}`}
        className={`piece-body${glowing ? ' glowing' : ''}${picked ? ' picked' : ''}`}
        initial={{ scale: enterFrom ? 0.5 : 0.8 }}
        animate={{ scale: [null, 1.1, 1] }}
        transition={{ duration: 0.28, delay: enterFrom ? 0 : 0.06 }}
      >
        <PieceArt piece={piece} />
      </motion.div>
    </motion.div>
  )
}
