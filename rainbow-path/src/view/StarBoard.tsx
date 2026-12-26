import { useRef, type PointerEvent } from 'react'
import { drawnSteps, type StarRound } from '../rules/round'
import { PieceArt } from './PieceArt'
import { pieceOf } from './geometry'
import { StarArt } from './StarArt'
import { S } from './strings'

/** The finger touches a cell only this far around its middle (parts of a cell), or one that
 * cuts a corner would draw where nobody meant to. */
const REACH = 0.4
/** A finger that has not moved for so long is only resting there, and another may take over. */
const RESTING_MS = 300

interface Props {
  round: StarRound
  hint: number | null
  /** These cells have been passed, and their stars taken along. */
  passed: number
  onDraw: (cell: number) => void
}

export function StarBoard({ round, hint, passed, onDraw }: Props) {
  const frame = useRef<HTMLDivElement>(null)
  const finger = useRef<{ id: number; x: number; y: number; cell: number | null; movedAt: number } | null>(null)
  const { cols, rows, stars, road } = round
  const steps = drawnSteps(round)
  const isDone = road[road.length - 1] === cols * rows - 1

  const cellAt = (x: number, y: number): number | null => {
    const r = frame.current?.getBoundingClientRect()
    if (!r || r.width === 0) return null
    const [across, down] = [((x - r.left) / r.width) * cols, ((y - r.top) / r.height) * rows]
    const [col, row] = [Math.floor(across), Math.floor(down)]
    if (col < 0 || row < 0 || col >= cols || row >= rows) return null
    return Math.hypot(across - col - 0.5, down - row - 0.5) <= REACH ? row * cols + col : null
  }
  const lift = (e: PointerEvent) => {
    if (finger.current?.id === e.pointerId) finger.current = null
  }

  return (
    <div
      ref={frame} className="board drawing" style={{ gridTemplate: `repeat(${rows}, 1fr) / repeat(${cols}, 1fr)` }}
      onPointerDown={(e) => {
        if (finger.current && performance.now() - finger.current.movedAt < RESTING_MS) return
        const at = (e.target as HTMLElement).closest<HTMLElement>('[data-cell]')
        const cell = at ? Number(at.dataset.cell) : null
        finger.current = { id: e.pointerId, x: e.clientX, y: e.clientY, cell, movedAt: performance.now() }
        frame.current?.setPointerCapture?.(e.pointerId)
        if (cell !== null) onDraw(cell)
      }}
      onPointerMove={(e) => {
        const from = finger.current
        if (from?.id !== e.pointerId) return
        const far = Math.hypot(e.clientX - from.x, e.clientY - from.y)
        if (far > 2) from.movedAt = performance.now()
        // A quick finger jumps over cells; look at the way in between too.
        const count = Math.max(1, Math.ceil(far / 8))
        const { x, y } = from
        for (let i = 1; i <= count; i++) {
          const cell = cellAt(x + ((e.clientX - x) * i) / count, y + ((e.clientY - y) * i) / count)
          if (cell === null || cell === from.cell) continue
          from.cell = cell
          onDraw(cell)
        }
        from.x = e.clientX
        from.y = e.clientY
      }}
      onPointerUp={lift}
      onPointerCancel={lift}
    >
      {stars.map((count, cell) => {
        const at = road.indexOf(cell)
        const step = steps[at]
        return (
          <button key={cell} type="button" className={`cell${hint === cell ? ' hint' : ''}`} data-cell={cell} aria-label={count ? `${S.cell} ${count}` : S.cell} onClick={(e) => e.detail === 0 && onDraw(cell)}>
            {step && <PieceArt {...pieceOf(step, at === road.length - 1 && !isDone)} />}
            {count > 0 && <span className={`star-place${at >= 0 && at < passed ? ' taken' : ''}`}><StarArt count={count} /></span>}
          </button>
        )
      })}
    </div>
  )
}
