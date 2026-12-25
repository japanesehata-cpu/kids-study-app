import type { Cells, Piece } from '../types'

export { seeded } from '../../../shared/__tests__/seeded'

/** Builds a board from 16 values: 0 empty, positive a fairy, negative a caterpillar, 'R' a
 * rainbow butterfly, 'S' a sleeping bud. */
export function cellsOf(...values: (number | 'R' | 'S')[]): Cells {
  return values.map((v, i): Piece | null => {
    const id = i + 1
    if (v === 'R') return { id, kind: 'rainbow', value: 2 }
    if (v === 'S') return { id, kind: 'sleeper', value: 1 }
    return v === 0 ? null : { id, kind: v > 0 ? 'fairy' : 'caterpillar', value: Math.abs(v) }
  })
}

export function valuesOf(cells: Cells): (number | 'R' | 'S')[] {
  return cells.map((p) => {
    if (!p) return 0
    if (p.kind === 'rainbow') return 'R'
    if (p.kind === 'sleeper') return 'S'
    return p.kind === 'fairy' ? p.value : -p.value
  })
}
