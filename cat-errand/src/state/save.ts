import { readJson, removeKey, writeJson } from '../lib/storage'
import { KINDS, type Kind } from '../rules/level'
import { rightRows, type Round } from '../rules/round'
import type { Card, Ring } from '../rules/walk'

export const SAVE_KEY = 'cat-errand:save:v1'

export interface Save {
  version: 1
  /** Finished so far. The town, who asks and the difficulty follow from it. */
  rounds: number
  /** So many errands in a row were settled by the first walk. */
  row: number
  /** The highest score of an errand. */
  best: number
  round: Round | null
  /** The kinds whose round of practice is done. */
  practised: Kind[]
}

export const emptySave = (): Save => ({ version: 1, rounds: 0, row: 0, best: 0, round: null, practised: [] })

export function writeSave(save: Save): void {
  writeJson(SAVE_KEY, save)
}

/** Forgets everything but the sound setting: the next visit is like the very first. */
export function eraseSave(): void {
  removeKey(SAVE_KEY)
}

// Looking through every row takes too long for more.
const [SIDE_MAX, HAND_MAX, SLOTS_MAX, STEPS_MAX] = [5, 6, 4, 4]
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null
const isCount = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0
const isSide = (v: unknown): v is number => isCount(v) && v >= 3 && v <= SIDE_MAX
const isCard = (v: unknown): v is Card =>
  isRecord(v) && isCount(v.side) && v.side <= 3 && isCount(v.steps) && v.steps >= 1 && v.steps <= STEPS_MAX && (v.jump === undefined || (v.jump === true && v.steps === 2))
const isRing = (v: unknown, places: number): v is Ring | null =>
  v === null || (isRecord(v) && isCount(v.from) && isCount(v.size) && isCount(v.times) && v.size >= 1 && v.times >= 2 && v.times <= 3 && v.from + v.size <= places)

function readRound(raw: unknown): Round | null {
  if (!isRecord(raw)) return null
  const { kind, cols, rows, start, goal, items, ponds, rocks, hand, slots, ring, given, tries, practice } = raw
  if (!KINDS.includes(kind as Kind) || !isSide(cols) || !isSide(rows) || !isCount(tries)) return null
  const isCell = (v: unknown): v is number => isCount(v) && v < cols * rows
  const areCells = (v: unknown): v is number[] => Array.isArray(v) && v.every(isCell)
  if (!isCell(start) || !isCell(goal) || !areCells(items) || !areCells(ponds) || !areCells(rocks) || items.length < 1 || items.length > 2) return null
  if (!Array.isArray(hand) || hand.length > HAND_MAX || !hand.every(isCard)) return null
  if (!Array.isArray(slots) || slots.length < 1 || slots.length > Math.min(SLOTS_MAX, hand.length) || !isRing(ring, slots.length)) return null
  const isInHand = (v: unknown): v is number => isCount(v) && v < hand.length
  const filled = Array.isArray(given) && given.length === slots.length && given.every(isInHand) ? given : null
  if (kind === 'fix' && !filled) return null
  const round: Round = {
    kind: kind as Kind, cols, rows, start, goal, items, ponds, rocks, hand, ring, given: filled, tries, ...(practice === true && { practice }),
    // A card that is damaged, or there twice, goes back to the hand.
    slots: slots.map((v, i) => (isInHand(v) && slots.indexOf(v) === i ? v : null)),
  }
  return rightRows(round).length > 0 ? round : null
}

/** Reads the save piece by piece: a damaged round does not take the town with it. */
export function loadSave(): Save {
  const raw = readJson(SAVE_KEY)
  if (!isRecord(raw)) return emptySave()
  const count = (v: unknown) => (isCount(v) ? v : 0)
  return {
    version: 1, rounds: count(raw.rounds), row: count(raw.row), best: count(raw.best), round: readRound(raw.round),
    practised: KINDS.filter((kind) => Array.isArray(raw.practised) && raw.practised.includes(kind)),
  }
}
