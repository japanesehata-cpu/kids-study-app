import { readJson, removeKey, writeJson } from '../lib/storage'
import { FRIENDS, hasTail, isSpecial, lovesSnack, type Friend } from '../rules/friends'
import { DOWN_AFTER, MAX_LEVEL, UP_AFTER } from '../rules/level'
import { COVERS, GAME_SIZE, MAX_STEP, RECENT_MAX, ROUND_KINDS, TINTS, isByPlace, orderOf, type Cover, type Round, type RoundKind } from '../rules/rounds'

export const SAVE_KEY = 'hide-and-seek:save:v1'

export interface Save {
  version: 1
  /** Finished. */
  games: number
  round: Round | null
  /** The kinds of this game's rounds. */
  order: RoundKind[]
  /** Found in this game. With all of them, it is time for ばあ！ */
  party: Friend[]
  met: Friend[]
  recent: Friend[]
  level: number
  streak: number
}

export function emptySave(): Save {
  // The first game's order is fixed, so no randomness is needed here.
  return { version: 1, games: 0, round: null, order: orderOf(0, () => 0), party: [], met: [], recent: [], level: 0, streak: 0 }
}

export function writeSave(save: Save): void {
  writeJson(SAVE_KEY, save)
}

/** Forgets everything but the sound setting: the next visit is like the very first. */
export function eraseSave(): void {
  removeKey(SAVE_KEY)
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null
const isCount = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0
const oneOf = <T,>(all: readonly T[]) => (v: unknown): v is T => all.includes(v as T)
const isFriend = oneOf(FRIENDS)
/** Without the damaged ones, and nobody twice. */
const list = <T,>(v: unknown, is: (item: unknown) => item is T): T[] => (Array.isArray(v) ? [...new Set(v.filter(is))] : [])

function readRound(raw: unknown): Round | null {
  if (!isRecord(raw) || !oneOf(ROUND_KINDS)(raw.kind) || !isFriend(raw.target)) return null
  const { kind, target } = raw
  const friends = list(raw.friends, isFriend)
  const covers = list<Cover>(raw.covers, oneOf(COVERS))
  if (friends.length < 2 || friends.length > 4 || !friends.includes(target)) return null
  if (friends.some((f) => isSpecial(f) !== isSpecial(target)) || (kind === 'snack' && !lovesSnack(target))) return null
  if (covers.length !== (isByPlace(kind) ? friends.length : 1)) return null
  return {
    kind, target, friends, covers,
    part: raw.part === 'tail' && kind === 'who' && hasTail(target) ? 'tail' : 'top',
    tint: !isSpecial(target) && oneOf(TINTS)(raw.tint) ? raw.tint : null,
    step: isCount(raw.step) ? Math.min(MAX_STEP, raw.step) : 0,
  }
}

/** Reads the save piece by piece: a damaged part goes back to its initial state without
 * taking the rest (above all, the friends met) with it. */
export function loadSave(): Save {
  const save = emptySave()
  const raw = readJson(SAVE_KEY)
  if (!isRecord(raw)) return save
  save.met = list(raw.met, isFriend)
  save.party = list(raw.party, isFriend).slice(0, GAME_SIZE)
  save.recent = list(raw.recent, isFriend).slice(-RECENT_MAX)
  if (isCount(raw.games)) save.games = raw.games
  const order = (Array.isArray(raw.order) ? raw.order : []).filter(oneOf(ROUND_KINDS))
  save.order = order.length === GAME_SIZE ? order : orderOf(save.games, Math.random)
  if (isCount(raw.level) && raw.level <= MAX_LEVEL) save.level = raw.level
  if (Number.isInteger(raw.streak) && (raw.streak as number) < UP_AFTER && (raw.streak as number) > -DOWN_AFTER) save.streak = raw.streak as number
  save.round = save.party.length < GAME_SIZE ? readRound(raw.round) : null
  return save
}
