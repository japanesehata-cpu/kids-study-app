import { createBoard, playTurn, rescue, statusOf, type Turn } from '../rules/board'
import { fieldAfter, pickTarget, pickTwists } from '../rules/fields'
import { earnsDance } from '../rules/golden'
import { plant } from '../rules/garden'
import { pickGuest, type GuestId } from '../rules/guests'
import { residentCount } from '../rules/residents'
import { isFilled, scoreOf } from '../rules/score'
import type { Board, Direction, FieldId, Rng } from '../rules/types'
import type { GuideId, Save } from './save'

export interface Finished {
  field: FieldId
  /** All its flowers opened; otherwise nothing could move any more. */
  filled: boolean
  score: number
  /** More than this field has ever brought. */
  record: boolean
  /** The highest score of this field before, 0 when there was none. */
  best: number
  /** All points from before this field. */
  pointsBefore: number
  /** Who came for the golden dance; null when too few flowers were golden for one. */
  guest: GuestId | null
}

/** Indexes of those who moved in with this field's points. */
export function arrivalsOf({ pointsBefore, score }: Pick<Finished, 'pointsBefore' | 'score'>): number[] {
  const before = residentCount(pointsBefore)
  return Array.from({ length: residentCount(pointsBefore + score) - before }, (_, i) => before + i)
}

export interface Session {
  save: Save
  /** The board on screen. After the field has ended it stays visible while `finished` is set,
   * although the save has already moved on. */
  board: Board
  finished: Finished | null
}

/** Counts the field and moves the save on: to the next field, or, when it was not filled, to
 * the same one from the beginning. */
function finish(save: Save, board: Board, rng: Rng): Session {
  const { field } = board
  const filled = isFilled(board)
  const score = scoreOf(board)
  const best = save.best[field] ?? 0
  const record = score > best
  const { [field]: _ended, ...boards } = save.boards
  const next: Save = { ...save, boards, points: save.points + score }
  if (record) next.best = { ...save.best, [field]: score }
  if (filled) {
    next.lastField = fieldAfter(field)
    if (!save.clearedFields.includes(field)) next.clearedFields = [...save.clearedFields, field]
  }
  const guest = filled && earnsDance(board) ? pickGuest(save.metGuests, save.lastGuest, rng) : null
  if (guest) {
    next.lastGuest = guest
    if (!save.metGuests.includes(guest)) next.metGuests = [...save.metGuests, guest]
  }
  return { save: next, board, finished: { field, filled, score, record, best, pointsBefore: save.points, guest } }
}

/** Continues the field where it was left, or starts it. */
export function openField(save: Save, field: FieldId, rng: Rng): Session {
  let board = save.boards[field]
  let { lastTarget, lastTwists } = save
  // Left when the butterflies still came every time: such a board ends now.
  if (board && statusOf(board) === 'stuck') return finish({ ...save, lastField: field }, board, rng)
  if (!board) {
    const twists = pickTwists(field, lastTwists, rng)
    const target = pickTarget(field, twists, lastTarget, rng)
    if (field === 'various') {
      lastTarget = target
      lastTwists = twists
    }
    board = createBoard(field, target, twists, rng)
  }
  return {
    save: { ...save, lastField: field, lastTarget, lastTwists, boards: { ...save.boards, [field]: board } },
    board,
    finished: null,
  }
}

export function swipe(session: Session, dir: Direction, rng: Rng): { session: Session; turn: Turn } | null {
  if (session.finished || statusOf(session.board) !== 'playing') return null
  const turn = playTurn(session.board, dir, rng)
  if (!turn) return null
  const { board } = turn
  const save: Save = {
    ...session.save,
    garden: plant(session.save.garden, board.target, turn.gilded),
    boards: { ...session.save.boards, [board.field]: board },
  }
  const status = statusOf(board)
  const over = status === 'complete' || status === 'stuck'
  return { turn, session: over ? finish(save, board, rng) : { save, board, finished: null } }
}

export function rescuePieces(session: Session, chosen: number[]): Session | null {
  if (statusOf(session.board) !== 'rescue') return null
  const board = rescue(session.board, chosen)
  if (!board) return null
  return { ...session, board, save: { ...session.save, boards: { ...session.save.boards, [board.field]: board } } }
}

export function markGuideSeen(session: Session, guide: GuideId): Session {
  if (session.save.seenGuides.includes(guide)) return session
  return { ...session, save: { ...session.save, seenGuides: [...session.save.seenGuides, guide] } }
}
