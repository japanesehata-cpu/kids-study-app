import { CATERPILLAR_BITES, CELL_COUNT, FIELDS, MAX_CATERPILLARS, RESCUE_PICKS, flowerGoal, maxPetals } from './fields'
import { canMove, planMove } from './move'
import type { Board, Cells, Direction, FieldId, MovePlan, Piece, Rng } from './types'

const pick = <T>(items: T[], rng: Rng): T => items[Math.floor(rng() * items.length)]

function newFairy(field: FieldId, target: number, id: number, rng: Rng): Piece {
  return { id, kind: 'fairy', value: 1 + Math.floor(rng() * maxPetals(field, target)) }
}

function drawNext(field: FieldId, target: number, cells: Cells, id: number, rng: Rng): Piece {
  const chance = FIELDS[field].caterpillarChance
  const caterpillars = cells.filter((p) => p?.kind === 'caterpillar').length
  if (chance > 0 && caterpillars < MAX_CATERPILLARS && rng() < chance) {
    return { id, kind: 'caterpillar', value: pick(CATERPILLAR_BITES, rng) }
  }
  return newFairy(field, target, id, rng)
}

export function createBoard(field: FieldId, target: number, rng: Rng): Board {
  const cells: Cells = Array(CELL_COUNT).fill(null)
  let id = 1
  for (let i = 0; i < FIELDS[field].startFairies; i++) {
    const empty = cells.flatMap((p, cell) => (p ? [] : [cell]))
    cells[pick(empty, rng)] = newFairy(field, target, id++, rng)
  }
  return { field, target, cells, next: drawNext(field, target, cells, id++, rng), bloomed: 0, nextId: id }
}

export interface Turn {
  board: Board
  plan: MovePlan
  blooms: number
}

/** Plays one swipe, or returns null when nothing can go that way. */
export function playTurn(board: Board, dir: Direction, rng: Rng): Turn | null {
  const plan = planMove(board.cells, board.target, dir)
  if (!plan.moved) return null
  const cells = [...plan.cells]
  cells[pick(plan.entries, rng)] = board.next
  const blooms = plan.merges.filter((m) => m.kind === 'bloom').length
  return {
    plan,
    blooms,
    board: {
      ...board,
      cells,
      next: drawNext(board.field, board.target, cells, board.nextId, rng),
      nextId: board.nextId + 1,
      bloomed: board.bloomed + blooms,
    },
  }
}

export type Status = 'playing' | 'rescue' | 'complete'

export function statusOf(board: Board): Status {
  if (board.bloomed >= flowerGoal(board.field)) return 'complete'
  return canMove(board.cells, board.target) ? 'playing' : 'rescue'
}

/** The butterflies take the chosen pieces away. Null unless exactly the right number of
 * different, occupied cells was chosen. */
export function rescue(board: Board, chosen: number[]): Board | null {
  const valid = new Set(chosen.filter((cell) => board.cells[cell]))
  if (valid.size !== RESCUE_PICKS || chosen.length !== RESCUE_PICKS) return null
  return { ...board, cells: board.cells.map((p, cell) => (valid.has(cell) ? null : p)) }
}
