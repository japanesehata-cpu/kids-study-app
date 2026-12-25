import type { Cells, Piece } from '../types'

export { seeded } from '../../../shared/__tests__/seeded'

/** Builds a board from 16 numbers: 0 empty, positive a fairy, negative a caterpillar. */
export function cellsOf(...values: number[]): Cells {
  return values.map((v, i): Piece | null =>
    v === 0 ? null : { id: i + 1, kind: v > 0 ? 'fairy' : 'caterpillar', value: Math.abs(v) },
  )
}

export function valuesOf(cells: Cells): number[] {
  return cells.map((p) => (p ? (p.kind === 'fairy' ? p.value : -p.value) : 0))
}
