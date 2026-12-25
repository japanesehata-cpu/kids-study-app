export type FieldId = 'first' | 'ten' | 'caterpillar' | 'various'
export type Direction = 'up' | 'down' | 'left' | 'right'
export type Rng = () => number

export interface Piece {
  /** Identifies the same piece across turns so the view can slide it. Not saved. */
  id: number
  kind: 'fairy' | 'caterpillar'
  /** Petals a fairy carries, or petals a caterpillar eats. */
  value: number
}

export type Cells = (Piece | null)[]

export interface Board {
  field: FieldId
  target: number
  cells: Cells
  next: Piece
  bloomed: number
  nextId: number
}

export type MergeKind = 'merge' | 'bloom' | 'eat'

export interface Merge {
  kind: MergeKind
  /** Where it happens — the cell of the piece that stayed put. */
  at: number
  from: number
  stayed: Piece
  moved: Piece
}

export interface MovePlan {
  dir: Direction
  /** False when nothing can go that way: not a turn. */
  moved: boolean
  /** Ids of the pieces that travel one cell. */
  movingIds: number[]
  merges: Merge[]
  /** The board afterwards, before the next piece comes in. */
  cells: Cells
  /** The empty edge cells the next piece may enter from — one per line that moved. */
  entries: number[]
}
