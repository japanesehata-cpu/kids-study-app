export type FieldId = 'first' | 'ten' | 'caterpillar' | 'various'
export type Direction = 'up' | 'down' | 'left' | 'right'
export type Rng = () => number

/** Something other than a fairy that makes a field different. */
export type Twist = 'caterpillar' | 'rainbow' | 'sleeper'

export interface Piece {
  /** Identifies the same piece across turns so the view can slide it. Not saved. */
  id: number
  kind: 'fairy' | Twist
  /** Petals a fairy carries, petals a caterpillar eats, how many times over a rainbow
   * butterfly makes them, or flowers a sleeping bud opens into. */
  value: number
}

export type Cells = (Piece | null)[]

export interface Board {
  field: FieldId
  target: number
  twists: Twist[]
  cells: Cells
  next: Piece
  bloomed: number
  /** For each flower that has bloomed, in order, whether it is a golden one. */
  golden: boolean[]
  /** A flower could have opened since the last one did, but the swipe went elsewhere. */
  missed: boolean
  /** A butterfly is here, to help once when nothing can move any more. */
  helper: boolean
  nextId: number
}

export type MergeKind = 'merge' | 'bloom' | 'eat' | 'double'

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
  /** Sleeping buds that open because a flower bloomed right next to them. */
  wakes: { cell: number; piece: Piece }[]
  /** The board afterwards, before the next piece comes in. */
  cells: Cells
  /** The empty cells the next piece may enter at — one per line that moved, at the back. */
  entries: number[]
}
