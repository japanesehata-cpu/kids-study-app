import { CELL_COUNT, FIELDS, MAX_PER_TWIST, RESCUE_PICKS, TWIST_CHANCE, TWIST_VALUES, drawPetals } from './fields'
import { completesLap, gild, misses } from './golden'
import { canMove, flowersOf, planMove } from './move'
import { isFilled } from './score'
import type { Board, Cells, Direction, FieldId, MovePlan, Piece, Rng, Twist } from './types'

const pick = <T>(items: T[], rng: Rng): T => items[Math.floor(rng() * items.length)]

function newFairy(field: FieldId, target: number, id: number, rng: Rng): Piece {
  return { id, kind: 'fairy', value: drawPetals(field, target, rng) }
}

const newTwist = (kind: Twist, id: number, rng: Rng): Piece => ({ id, kind, value: pick(TWIST_VALUES[kind], rng) })

function drawNext({ field, target, twists }: Pick<Board, 'field' | 'target' | 'twists'>, cells: Cells, id: number, rng: Rng): Piece {
  const free = twists.filter((twist) => cells.filter((p) => p?.kind === twist).length < MAX_PER_TWIST)
  if (free.length > 0 && rng() < TWIST_CHANCE) return newTwist(pick(free, rng), id, rng)
  return newFairy(field, target, id, rng)
}

const emptyCells = (cells: Cells): number[] => cells.flatMap((p, cell) => (p ? [] : [cell]))

/** Sleeping buds can be all that is left, or shut a lone piece in a corner. An extra fairy
 * then joins, so that a board is only ever stuck when it is full and there are enough
 * pieces for the butterfly to take. Returns the next free id. */
function unlock(cells: Cells, field: FieldId, target: number, nextId: number, rng: Rng): number {
  let id = nextId
  for (let empty = emptyCells(cells); empty.length > 0 && !canMove(cells, target); empty = emptyCells(cells)) {
    cells[pick(empty, rng)] = newFairy(field, target, id++, rng)
  }
  return id
}

export function createBoard(field: FieldId, target: number, twists: Twist[], rng: Rng): Board {
  const cells: Cells = Array(CELL_COUNT).fill(null)
  let id = 1
  for (let i = 0; i < FIELDS[field].startFairies; i++) cells[pick(emptyCells(cells), rng)] = newFairy(field, target, id++, rng)
  // One of each from the start: what is special about this field shows straight away.
  for (const twist of twists) cells[pick(emptyCells(cells), rng)] = newTwist(twist, id++, rng)
  id = unlock(cells, field, target, id, rng)
  const next = drawNext({ field, target, twists }, cells, id++, rng)
  return { field, target, twists, cells, next, bloomed: 0, golden: [], missed: false, helper: false, nextId: id }
}

export interface Turn {
  board: Board
  plan: MovePlan
  blooms: number
  /** For each flower of this turn, whether it is golden (see `gild` for the order). */
  gilded: boolean[]
  /** They complete a run of golden flowers. */
  lap: boolean
}

/** Plays one swipe, or returns null when nothing can go that way. */
export function playTurn(board: Board, dir: Direction, rng: Rng): Turn | null {
  const plan = planMove(board.cells, board.target, dir)
  if (!plan.moved) return null
  const cells = [...plan.cells]
  cells[pick(plan.entries, rng)] = board.next
  const id = unlock(cells, board.field, board.target, board.nextId, rng)
  const blooms = flowersOf(plan)
  const gilded = gild(board, plan)
  const golden = [...board.golden, ...gilded]
  const lap = completesLap(board.golden, golden)
  return {
    plan,
    blooms,
    gilded,
    lap,
    board: {
      ...board,
      cells,
      next: drawNext(board, cells, id, rng),
      nextId: id + 1,
      bloomed: board.bloomed + blooms,
      golden,
      missed: misses(board, plan),
      helper: board.helper || lap,
    },
  }
}

export type Status = 'playing' | 'rescue' | 'complete' | 'stuck'

export function statusOf(board: Board): Status {
  if (isFilled(board)) return 'complete'
  if (canMove(board.cells, board.target)) return 'playing'
  return board.helper ? 'rescue' : 'stuck'
}

/** Anyone awake can be taken for a walk. */
export const canBeRescued = (piece: Piece | null): boolean => piece !== null && piece.kind !== 'sleeper'

/** The butterfly takes the chosen pieces away, and is gone with them. Null unless exactly the
 * right number of different cells with someone awake was chosen. */
export function rescue(board: Board, chosen: number[]): Board | null {
  const valid = new Set(chosen.filter((cell) => canBeRescued(board.cells[cell])))
  if (valid.size !== RESCUE_PICKS || chosen.length !== RESCUE_PICKS) return null
  return { ...board, cells: board.cells.map((p, cell) => (valid.has(cell) ? null : p)), missed: false, helper: false }
}
