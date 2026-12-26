import { MOST_PETALS_EATEN_FROM, SIZE } from './fields'
import type { Cells, Direction, Merge, MergeKind, MovePlan, Piece } from './types'

export const DIRECTIONS: Direction[] = ['up', 'down', 'left', 'right']

/** Cell indexes of one line, starting at the edge the pieces travel towards. */
function lineCells(dir: Direction, line: number): number[] {
  return Array.from({ length: SIZE }, (_, step) => {
    const back = SIZE - 1 - step
    switch (dir) {
      case 'left': return line * SIZE + step
      case 'right': return line * SIZE + back
      case 'up': return step * SIZE + line
      case 'down': return back * SIZE + line
    }
  })
}

/** What two pieces become when they meet, or null if they just block each other. */
export function combine(a: Piece, b: Piece, target: number): { kind: MergeKind; value: number } | null {
  if (a.kind === 'fairy' && b.kind === 'fairy') {
    const value = a.value + b.value
    if (value > target) return null
    return { kind: value === target ? 'bloom' : 'merge', value }
  }
  if (a.kind !== 'fairy' && b.kind !== 'fairy') return null
  const [fairy, twist] = a.kind === 'fairy' ? [a, b] : [b, a]
  if (twist.kind === 'rainbow') {
    const value = fairy.value * twist.value
    if (value > target) return null
    return { kind: value === target ? 'bloom' : 'double', value }
  }
  if (twist.kind === 'caterpillar' && fairy.value <= MOST_PETALS_EATEN_FROM) {
    const value = fairy.value - twist.value
    return value >= 1 ? { kind: 'eat', value } : null
  }
  return null
}

/** The cells above, below, left and right of this one. */
function neighbours(cell: number): number[] {
  const column = cell % SIZE
  return [
    ...(column > 0 ? [cell - 1] : []),
    ...(column < SIZE - 1 ? [cell + 1] : []),
    ...(cell >= SIZE ? [cell - SIZE] : []),
    ...(cell < SIZE * (SIZE - 1) ? [cell + SIZE] : []),
  ]
}

/** The one place that decides what a swipe does. The preview while the finger is down and
 * the turn itself both use it, so what the child sees is always what happens. */
export function planMove(cells: Cells, target: number, dir: Direction): MovePlan {
  const next = [...cells]
  const movingIds: number[] = []
  const merges: Merge[] = []
  const entries: number[] = []

  for (let line = 0; line < SIZE; line++) {
    const path = lineCells(dir, line)
    // Once something in the line gives way, everything behind it steps forward together, so
    // no second merge can happen in the same line.
    let shifted = false
    let entry: number | null = null
    for (let step = 1; step < SIZE; step++) {
      const ahead = path[step - 1]
      const here = path[step]
      const piece = next[here]
      if (piece?.kind === 'sleeper') {
        // Never moves, and so parts the line in two that go on separately.
        shifted = false
        continue
      }
      if (!piece) {
        if (shifted) entry = here
        continue
      }
      const blocker = next[ahead]
      if (!blocker) {
        next[ahead] = piece
      } else {
        const result = shifted ? null : combine(blocker, piece, target)
        if (!result) continue
        merges.push({ kind: result.kind, at: ahead, from: here, stayed: blocker, moved: piece })
        // The traveller's id lives on, so the view shows it sliding in and becoming the result.
        next[ahead] = result.kind === 'bloom' ? null : { id: piece.id, kind: 'fairy', value: result.value }
      }
      next[here] = null
      movingIds.push(piece.id)
      shifted = true
      entry = here
    }
    if (entry !== null) entries.push(entry)
  }

  const wakes = [...new Set(merges.filter((m) => m.kind === 'bloom').flatMap((m) => neighbours(m.at)))].flatMap((cell) => {
    const piece = next[cell]
    return piece?.kind === 'sleeper' ? [{ cell, piece }] : []
  })
  for (const { cell } of wakes) next[cell] = null
  return { dir, moved: entries.length > 0, movingIds, merges, wakes, cells: next, entries }
}

/** Flowers a turn brings: every bloom, and every sleeping bud it wakes. */
export function flowersOf({ merges, wakes }: MovePlan): number {
  return merges.filter((m) => m.kind === 'bloom').length + wakes.length
}

/** Whether some swipe would open a flower right now. */
export function canBloom(cells: Cells, target: number): boolean {
  return DIRECTIONS.some((dir) => flowersOf(planMove(cells, target, dir)) > 0)
}

export function canMove(cells: Cells, target: number): boolean {
  return DIRECTIONS.some((dir) => planMove(cells, target, dir).moved)
}
