import { readJson, removeKey, writeJson } from '../lib/storage'
import type { Piece } from '../rules/road'
import { draw, isGoodSky, isSolvable, type Round, type StarRound, type TurnRound } from '../rules/round'

export const SAVE_KEY = 'rainbow-path:save:v1'

export interface Save {
  version: 1
  /** Finished so far. The islands and the difficulty follow from it. */
  rounds: number
  /** So many rounds in a row were settled by the first run. */
  row: number
  /** The highest score of a round. */
  best: number
  round: Round | null
}

export const emptySave = (): Save => ({ version: 1, rounds: 0, row: 0, best: 0, round: null })

export function writeSave(save: Save): void {
  writeJson(SAVE_KEY, save)
}

/** Forgets everything but the sound setting: the next visit is like the very first. */
export function eraseSave(): void {
  removeKey(SAVE_KEY)
}

const SIDE_MAX = 4
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null
const isCount = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0
const isSide = (v: unknown): v is number => isCount(v) && v >= 2 && v <= SIDE_MAX
const isPiece = (v: unknown): v is Piece | null => v === null || (isRecord(v) && (v.shape === 'straight' || v.shape === 'curve') && isCount(v.turn))

function readRound(raw: unknown): Round | null {
  if (!isRecord(raw) || !isSide(raw.cols) || !isSide(raw.rows) || !isCount(raw.tries)) return null
  const { cols, rows, tries, kind } = raw
  const cells = cols * rows
  if (kind === 'plain' || kind === 'twins') {
    if (!Array.isArray(raw.pieces) || raw.pieces.length !== cells || !raw.pieces.every(isPiece)) return null
    const round: TurnRound = { kind, cols, rows, pieces: raw.pieces, tries }
    return isSolvable(round) ? round : null
  }
  if (kind !== 'stars' || !Array.isArray(raw.stars) || raw.stars.length !== cells || !raw.stars.every(isCount) || !isCount(raw.target)) return null
  const empty: StarRound = { kind, cols, rows, stars: raw.stars, target: raw.target, road: [], tries }
  if (!isGoodSky(empty)) return null
  const road = Array.isArray(raw.road) ? raw.road.filter(isCount) : []
  // Drawn again cell by cell, a damaged road ends where it stops making sense.
  return road.reduce<StarRound>((round, cell) => (round.road.includes(cell) ? round : draw(round, cell)), empty)
}

/** Reads the save piece by piece: a damaged round does not take the islands with it. */
export function loadSave(): Save {
  const raw = readJson(SAVE_KEY)
  if (!isRecord(raw)) return emptySave()
  const count = (v: unknown) => (isCount(v) ? v : 0)
  return { version: 1, rounds: count(raw.rounds), row: count(raw.row), best: count(raw.best), round: readRound(raw.round) }
}
