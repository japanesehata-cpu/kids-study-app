import { readJson, removeKey, writeJson } from '../lib/storage'
import { rowSizeOf } from '../rules/company'
import { DOWN_AFTER, MAX_LEVEL, UP_AFTER } from '../rules/level'
import { sameMember, type Member } from '../rules/members'
import { ROUNDS_PER_PARADE, ROUND_KINDS, isMember, kindsOf, type Round, type RoundKind } from '../rules/rounds'
import { ROW_MAX } from '../rules/score'

export const SAVE_KEY = 'sound-parade:save:v1'
export const SONGS_MAX = 6

export type Song = Member[]

export interface Save {
  version: 1
  /** Finished. Who is here and where the parade goes follow from it. */
  parades: number
  /** Rounds finished in this parade. After all of them it is time for one's own. */
  step: number
  kinds: RoundKind[]
  round: Round | null
  /** One's own parade. */
  row: Member[]
  marched: boolean
  /** The newest first. */
  songs: Song[]
  level: number
  streak: number
  /** The answer of the round before. */
  last: Member | null
}

export function emptySave(): Save {
  // The first parade's kinds are fixed, so no randomness is needed here.
  return { version: 1, parades: 0, step: 0, kinds: kindsOf(0, () => 0), round: null, row: [], marched: false, songs: [], level: 0, streak: 0, last: null }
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
const isKind = (v: unknown): v is RoundKind => ROUND_KINDS.includes(v as RoundKind)

/** All or nothing: half a song is a different song. */
function readRow(raw: unknown, max: number): Member[] | null {
  if (!Array.isArray(raw) || raw.length > max || !raw.every(isMember)) return null
  return raw.map(({ friend, instrument }) => ({ friend, instrument }))
}

function readRound(raw: unknown): Round | null {
  if (!isRecord(raw) || !isKind(raw.kind)) return null
  const members = readRow(raw.members, ROW_MAX)
  const options = readRow(raw.options, ROW_MAX)
  if (!members || !options || !Array.isArray(raw.open)) return null
  const open = raw.open.filter((p): p is number => isCount(p) && p < members.length)
  if (open.length === 0 || open.length !== raw.open.length || !isCount(raw.filled) || raw.filled >= open.length) return null
  if (!open.every((place) => options.some((o) => sameMember(o, members[place])))) return null
  return { kind: raw.kind, members, options, open, filled: raw.filled, misses: isCount(raw.misses) ? raw.misses : 0, clean: raw.clean !== false }
}

/** Reads the save piece by piece: a damaged part goes back to its initial state without
 * taking the rest (above all, the friends and the songs) with it. */
export function loadSave(): Save {
  const save = emptySave()
  const raw = readJson(SAVE_KEY)
  if (!isRecord(raw)) return save
  if (isCount(raw.parades)) save.parades = raw.parades
  save.songs = (Array.isArray(raw.songs) ? raw.songs : [])
    .map((song) => readRow(song, ROW_MAX))
    .filter((song) => song !== null && song.length > 0)
    .slice(0, SONGS_MAX) as Song[]
  if (isCount(raw.step) && raw.step <= ROUNDS_PER_PARADE) save.step = raw.step
  const kinds = (Array.isArray(raw.kinds) ? raw.kinds : []).filter(isKind)
  save.kinds = kinds.length === ROUNDS_PER_PARADE ? kinds : kindsOf(save.parades, Math.random)
  if (isCount(raw.level) && raw.level <= MAX_LEVEL) save.level = raw.level
  if (Number.isInteger(raw.streak) && (raw.streak as number) < UP_AFTER && (raw.streak as number) > -DOWN_AFTER) save.streak = raw.streak as number
  if (isMember(raw.last)) save.last = raw.last
  if (save.step < ROUNDS_PER_PARADE) {
    save.round = readRound(raw.round)
  } else {
    save.row = readRow(raw.row, rowSizeOf(save.parades)) ?? []
    save.marched = raw.marched === true
  }
  return save
}
