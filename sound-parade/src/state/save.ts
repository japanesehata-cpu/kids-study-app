import { readJson, removeKey, writeJson } from '../lib/storage'
import { DOWN_AFTER, FIRST_LEVEL, MAX_LEVEL, UP_AFTER } from '../rules/level'
import { COUNT_MAX, FRIENDS, INSTRUMENTS, type Friend, type Member } from '../rules/members'
import { ROUNDS_PER_PARADE, showsRule, type Round } from '../rules/rounds'
import { ROW_MAX, UNIT_MAX } from '../rules/score'

export const SAVE_KEY = 'sound-parade:save:v1'
export const SONGS_MAX = 6

export type Song = Member[]

export interface Save {
  version: 2
  /** Finished. Who is here and where the parade goes follow from it. */
  parades: number
  /** Rounds finished in this parade. After all of them it is time for one's own. */
  step: number
  round: Round | null
  /** The unit of one's own parade, which the march repeats. */
  row: Member[]
  marched: boolean
  /** Whole rows as they marched, the newest first. */
  songs: Song[]
  level: number
  streak: number
  /** The answer of the round before. */
  last: Member | null
}

export function emptySave(): Save {
  return { version: 2, parades: 0, step: 0, round: null, row: [], marched: false, songs: [], level: FIRST_LEVEL, streak: 0, last: null }
}

export function writeSave(save: Save): void {
  writeJson(SAVE_KEY, save)
}

/** Forgets everything but the sound setting: the next visit is like the very first. */
export function eraseSave(): void {
  removeKey(SAVE_KEY)
}

/** In version 1 every friend had a count of its own. Its songs go on sounding that way. */
const COUNTS_V1: Record<Friend, number> = {
  bear: 1, lion: 2, dragon: 3, sheep: 1, rabbit: 2, owl: 2, kitten: 2, puppy: 3, unicorn: 4, chick: 3, penguin: 2, squirrel: 4,
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null
const isCount = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0

function readMember(raw: unknown, old: boolean): Member | null {
  if (!isRecord(raw)) return null
  const friend = FRIENDS.find((f) => f === raw.friend)
  const instrument = INSTRUMENTS.find((i) => i === raw.instrument)
  if (!friend || !instrument) return null
  const count = old ? COUNTS_V1[friend] : raw.count
  return isCount(count) && count >= 1 && count <= COUNT_MAX ? { friend, instrument, count } : null
}

/** All or nothing: half a song is a different song. */
function readRow(raw: unknown, max: number, old = false): Member[] | null {
  if (!Array.isArray(raw) || raw.length > max) return null
  const row = raw.map((member) => readMember(member, old))
  return row.every((member) => member !== null) ? row : null
}

function readRound(raw: unknown): Round | null {
  if (!isRecord(raw)) return null
  const members = readRow(raw.members, ROW_MAX)
  const { unit, open, misses } = raw
  if (!members || !isCount(unit) || unit < 1 || !isCount(open) || open < unit || open >= members.length) return null
  // Without a repeat there would be nothing to find out.
  if (!members.every(({ count }, i) => i < unit || count === members[i - unit].count)) return null
  // Rounds of two friends, from before, had none to hear.
  if (!showsRule({ members, unit, open })) return null
  return { members, unit, open, misses: isCount(misses) ? misses : 0 }
}

/** Reads the save piece by piece: a damaged part goes back to its initial state without
 * taking the rest (above all, the friends and the songs) with it. */
export function loadSave(): Save {
  const save = emptySave()
  const raw = readJson(SAVE_KEY)
  if (!isRecord(raw)) return save
  const old = raw.version !== 2
  if (isCount(raw.parades)) save.parades = raw.parades
  save.songs = (Array.isArray(raw.songs) ? raw.songs : [])
    .map((song) => readRow(song, ROW_MAX, old))
    .filter((song) => song !== null && song.length > 0)
    .slice(0, SONGS_MAX) as Song[]
  if (isCount(raw.step) && raw.step <= ROUNDS_PER_PARADE) save.step = raw.step
  if (save.step === ROUNDS_PER_PARADE) save.marched = raw.marched === true
  // Rounds, rows and levels of version 1 mean something else.
  if (old) return save
  if (isCount(raw.level) && raw.level <= MAX_LEVEL) save.level = raw.level
  if (Number.isInteger(raw.streak) && (raw.streak as number) < UP_AFTER && (raw.streak as number) > -DOWN_AFTER) save.streak = raw.streak as number
  save.last = readMember(raw.last, false)
  if (save.step < ROUNDS_PER_PARADE) save.round = readRound(raw.round)
  else save.row = readRow(raw.row, UNIT_MAX) ?? []
  return save
}
