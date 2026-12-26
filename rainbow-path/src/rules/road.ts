/** The four sides of a cell, clockwise. A quarter turn adds one. */
export const UP = 0
export const RIGHT = 1
export const DOWN = 2
export const LEFT = 3
export type Side = 0 | 1 | 2 | 3

export type Shape = 'straight' | 'curve'
/** `turn` counts quarter turns: a straight joins up and down, a curve up and right. */
export interface Piece { shape: Shape; turn: number }

/** Cells are numbered from the top left, row by row. */
export interface Size { cols: number; rows: number }
/** A road comes in from above the first cell of its way and leaves below the last row. */
export interface Gate { from: number; to: number }
/** One cell of a road, with the sides where it is entered and left. */
export interface Step { cell: number; into: Side; out: Side }

export const opposite = (side: Side): Side => ((side + 2) % 4) as Side

/** The cell on that side, or null at the edge. */
export function beside({ cols, rows }: Size, cell: number, side: Side): number | null {
  const x = (cell % cols) + (side === RIGHT ? 1 : side === LEFT ? -1 : 0)
  const y = Math.floor(cell / cols) + (side === DOWN ? 1 : side === UP ? -1 : 0)
  return x >= 0 && y >= 0 && x < cols && y < rows ? y * cols + x : null
}

export const sideTowards = (size: Size, from: number, to: number): Side | null =>
  ([UP, RIGHT, DOWN, LEFT] as const).find((side) => beside(size, from, side) === to) ?? null

export const shapeOf = ({ into, out }: Step): Shape => (opposite(into) === out ? 'straight' : 'curve')

export function sidesOf({ shape, turn }: Piece): [Side, Side] {
  const first = (turn % 4) as Side
  return [first, ((first + (shape === 'straight' ? 2 : 1)) % 4) as Side]
}

/** Quarter turns until the piece leads the way of this step. */
export function turnsTo(piece: Piece, { into, out }: Step): number {
  for (let n = 0; n < 4; n++) {
    const sides = sidesOf({ shape: piece.shape, turn: piece.turn + n })
    if (sides.includes(into) && sides.includes(out)) return n
  }
  return Infinity
}

const known = new Map<string, Step[][]>()

/** Every way from a gate to the castle below it that does not cross itself. At most 184 (4×4). */
export function allRoads(size: Size, { from, to }: Gate): Step[][] {
  const key = `${size.cols},${size.rows},${from},${to}`
  const before = known.get(key)
  if (before) return before
  const roads: Step[][] = []
  const last = (size.rows - 1) * size.cols + to
  const go = (cell: number, into: Side, road: Step[]) => {
    for (const out of [UP, RIGHT, DOWN, LEFT] as const) {
      if (out === into) continue
      const here = [...road, { cell, into, out }]
      if (cell === last && out === DOWN) roads.push(here)
      const next = beside(size, cell, out)
      if (next !== null && !here.some((step) => step.cell === next)) go(next, opposite(out), here)
    }
  }
  go(from, UP, [])
  known.set(key, roads)
  return roads
}

/** Follows the pieces from a gate for as long as they lead on. */
export function follow(size: Size, pieces: (Piece | null)[], { from, to }: Gate): { steps: Step[]; arrived: boolean } {
  const steps: Step[] = []
  let cell: number | null = from
  let into: Side = UP
  while (cell !== null) {
    const piece: Piece | null = pieces[cell]
    const at = cell
    if (!piece || steps.some((step) => step.cell === at)) break
    const [a, b] = sidesOf(piece)
    if (a !== into && b !== into) break
    const out: Side = a === into ? b : a
    steps.push({ cell, into, out })
    if (out === DOWN && cell === (size.rows - 1) * size.cols + to) return { steps, arrived: true }
    cell = beside(size, cell, out)
    into = opposite(out)
  }
  return { steps, arrived: false }
}
