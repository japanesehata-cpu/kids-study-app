import { createBoard, playTurn, rescue, statusOf, type Turn } from '../rules/board'
import { fieldAfter, pickTarget } from '../rules/fields'
import { plant, visitorCount } from '../rules/garden'
import type { Board, Direction, FieldId, Rng } from '../rules/types'
import type { GuideId, Save } from './save'

export interface Finished {
  field: FieldId
  /** Index of a visitor who came for the first time during this field, if any. */
  visitor: number | null
}

export interface Session {
  save: Save
  /** The board on screen. After the last flower it stays visible while `finished` is set,
   * although the save has already moved on to the next field. */
  board: Board
  visitorsAtStart: number
  finished: Finished | null
}

/** Continues the field where it was left, or starts it. */
export function openField(save: Save, field: FieldId, rng: Rng): Session {
  let board = save.boards[field]
  let lastTarget = save.lastTarget
  if (!board) {
    const target = pickTarget(field, lastTarget, rng)
    if (field === 'various') lastTarget = target
    board = createBoard(field, target, rng)
  }
  return {
    save: { ...save, lastField: field, lastTarget, boards: { ...save.boards, [field]: board } },
    board,
    visitorsAtStart: visitorCount(save.garden.total),
    finished: null,
  }
}

export function swipe(session: Session, dir: Direction, rng: Rng): { session: Session; turn: Turn } | null {
  if (session.finished || statusOf(session.board) !== 'playing') return null
  const turn = playTurn(session.board, dir, rng)
  if (!turn) return null
  const { board } = turn
  const { field } = board
  const save: Save = {
    ...session.save,
    garden: plant(session.save.garden, board.target, turn.blooms),
    boards: { ...session.save.boards, [field]: board },
  }
  if (statusOf(board) !== 'complete') return { turn, session: { ...session, save, board } }

  delete save.boards[field]
  save.lastField = fieldAfter(field)
  if (!save.clearedFields.includes(field)) save.clearedFields = [...save.clearedFields, field]
  const visitors = visitorCount(save.garden.total)
  const visitor = visitors > session.visitorsAtStart ? visitors - 1 : null
  return { turn, session: { ...session, save, board, finished: { field, visitor } } }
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
