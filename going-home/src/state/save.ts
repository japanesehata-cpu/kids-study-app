import { readJson, removeKey, writeJson } from '../lib/storage'
import { DOWN_AFTER, FIRST_LEVEL, MAX_LEVEL, UP_AFTER } from '../rules/level'
import { MAX_PLACES, ROUNDS_PER_TRIP, type Round } from '../rules/rounds'
import { PLACES, TOOLS, WAYS, fits, type Place, type Tool, type Way } from '../rules/tools'

export const SAVE_KEY = 'going-home:save:v1'

export interface Save {
  version: 1
  /** How often the cat came home. The tools, the places and the time of day follow from it. */
  trips: number
  /** Rounds finished on this trip. After all of them she is at home. */
  step: number
  round: Round | null
  album: readonly Way[]
  level: number
  streak: number
  /** The places of the round before. */
  last: readonly Place[]
}

export function emptySave(): Save {
  return { version: 1, trips: 0, step: 0, round: null, album: [], level: FIRST_LEVEL, streak: 0, last: [] }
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

/** Names without repeats, or nothing at all: half a round is a different round. */
function readNames<T extends string>(raw: unknown, known: readonly T[]): T[] | null {
  if (!Array.isArray(raw) || new Set(raw).size !== raw.length) return null
  return raw.every((name) => known.includes(name)) ? raw : null
}

function readRound(raw: unknown): Round | null {
  if (!isRecord(raw)) return null
  const places = readNames<Place>(raw.places, PLACES)
  const shelf = readNames<Tool>(raw.shelf, TOOLS)
  const used = readNames<Tool>(raw.used, TOOLS)
  if (!places || !shelf || !used || places.length === 0 || places.length > MAX_PLACES || used.length >= places.length) return null
  if (!used.every((tool, i) => shelf.includes(tool) && fits(tool, places[i]))) return null
  return { places, shelf, used, slips: isCount(raw.slips) ? raw.slips : 0, here: isCount(raw.here) ? raw.here : 0, returns: isCount(raw.returns) ? raw.returns : 0 }
}

/** Reads the save piece by piece: a damaged part goes back to its initial state without
 * taking the rest (above all, the tools and the album) with it. */
export function loadSave(): Save {
  const save = emptySave()
  const raw = readJson(SAVE_KEY)
  if (!isRecord(raw)) return save
  if (isCount(raw.trips)) save.trips = raw.trips
  if (Array.isArray(raw.album)) save.album = WAYS.map(({ way }) => way).filter((way) => (raw.album as unknown[]).includes(way))
  if (isCount(raw.step) && raw.step <= ROUNDS_PER_TRIP) save.step = raw.step
  if (isCount(raw.level) && raw.level <= MAX_LEVEL) save.level = raw.level
  if (Number.isInteger(raw.streak) && (raw.streak as number) < UP_AFTER && (raw.streak as number) > -DOWN_AFTER) save.streak = raw.streak as number
  save.last = readNames<Place>(raw.last, PLACES) ?? []
  if (save.step < ROUNDS_PER_TRIP) save.round = readRound(raw.round)
  return save
}
