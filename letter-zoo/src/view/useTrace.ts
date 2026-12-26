import { useRef, useState, type PointerEvent, type RefObject } from 'react'
import { extend, judgeTrace, press, type Board } from '../rules/board'

/** A letter counts as touched only this far around its middle (parts of a cell), or a finger
 * that cuts a corner would take a letter nobody meant. */
const REACH = 0.4
/** A finger that has not moved for so long is only resting there, and another may take over. */
const RESTING_MS = 300

interface Handlers {
  onLetter: (letter: string, count: number) => void
  onFind: (index: number) => void
  onNear: () => void
  onLetGo: (path: number[]) => void
}

/** Follows one finger over the letters. Others, or a resting palm, do not disturb it. */
export function useTrace(board: Board, frame: RefObject<HTMLElement | null>, { onLetter, onFind, onNear, onLetGo }: Handlers) {
  const [path, setPath] = useState<number[]>([])
  // Several moves can arrive before React has drawn the first.
  const latest = useRef<number[]>([])
  const finger = useRef<{ id: number; x: number; y: number; over: boolean; movedAt: number } | null>(null)

  const show = (next: number[]) => {
    latest.current = next
    setPath(next)
  }

  /** True when it completes a name. */
  const take = (next: number[], always = false): boolean => {
    const before = latest.current
    if (next === before && !always) return false
    show(next)
    if (next.length === 0) return false
    if (always || next.length > before.length) onLetter(board.cells[next[next.length - 1]]!, next.length)
    const trace = judgeTrace(board, next)
    if (trace.kind !== 'word') return false
    show([])
    onFind(trace.index)
    return true
  }

  const touch = (cell: number): boolean => {
    const next = press(board, latest.current, cell)
    return next.includes(cell) && take(next, true)
  }

  const letGo = () => {
    finger.current = null
    const now = latest.current
    const { kind } = judgeTrace(board, now)
    if (now.length < 2 || kind === 'start') return
    show([])
    if (kind === 'part') onNear()
    else onLetGo(now)
  }

  const cellAt = (x: number, y: number): number | null => {
    const r = frame.current?.getBoundingClientRect()
    if (!r || r.width === 0) return null
    const across = ((x - r.left) / r.width) * board.cols
    const down = ((y - r.top) / r.height) * board.rows
    const [col, row] = [Math.floor(across), Math.floor(down)]
    if (col < 0 || row < 0 || col >= board.cols || row >= board.rows) return null
    return Math.hypot(across - col - 0.5, down - row - 0.5) <= REACH ? row * board.cols + col : null
  }

  return {
    path,
    /** For a press that comes without a pointer, as VoiceOver's does. */
    tap: (cell: number) => {
      touch(cell)
    },
    handlers: {
      onPointerDown: (e: PointerEvent<HTMLElement>) => {
        if (finger.current && performance.now() - finger.current.movedAt < RESTING_MS) return
        const at = (e.target as HTMLElement).closest<HTMLElement>('[data-cell]')
        finger.current = { id: e.pointerId, x: e.clientX, y: e.clientY, over: false, movedAt: performance.now() }
        frame.current?.setPointerCapture?.(e.pointerId)
        if (at) finger.current.over = touch(Number(at.dataset.cell))
      },
      onPointerMove: (e: PointerEvent<HTMLElement>) => {
        const from = finger.current
        // After a name is found, the rest of the same stroke means nothing.
        if (from?.id !== e.pointerId) return
        if (Math.hypot(e.clientX - from.x, e.clientY - from.y) > 2) from.movedAt = performance.now()
        if (from.over) return
        // A quick finger jumps over letters; look at the way in between too.
        const steps = Math.max(1, Math.ceil(Math.hypot(e.clientX - from.x, e.clientY - from.y) / 8))
        const { x, y } = from
        for (let i = 1; i <= steps && !from.over; i++) {
          const cell = cellAt(x + ((e.clientX - x) * i) / steps, y + ((e.clientY - y) * i) / steps)
          if (cell === null || cell === latest.current[latest.current.length - 1]) continue
          from.over = take(latest.current.length === 0 ? press(board, [], cell) : extend(board, latest.current, cell))
        }
        from.x = e.clientX
        from.y = e.clientY
      },
      onPointerUp: (e: PointerEvent<HTMLElement>) => {
        if (finger.current?.id === e.pointerId) letGo()
      },
      onPointerCancel: (e: PointerEvent<HTMLElement>) => {
        if (finger.current?.id === e.pointerId) letGo()
      },
    },
  }
}
