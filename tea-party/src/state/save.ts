import { readJson, removeKey, writeJson } from '../lib/storage'
import { EMPTY_TABLE, setTable, type Table } from '../rules/bell'
import { CAKES_MAX, CAKE_COLORS, TOPPINGS, TOPPINGS_MAX, fromCake, type Cake, type CakeColor, type Topping, type ToppingId } from '../rules/cake'
import { GUESTS, RECENT_MAX, type Guest } from '../rules/guests'
import { FIRST_MAX, MIN_MAX } from '../rules/level'
import { ORDER_KINDS, PARTY_SIZE, type Order, type OrderKind } from '../rules/orders'
import { COUNT_MAX, PLATE_MAX, TREATS, totalOf, treatsIn, type Counts, type Treat } from '../rules/treats'

export const SAVE_KEY = 'tea-party:save:v1'

export interface Save {
  /** In 1, the numbers began at 3 at most, and toppings had their place on the cake alone. */
  version: 2
  order: Order | null
  table: Table
  /** This guest has heard the bell before. */
  rung: boolean
  /** Who has been served at this party. */
  party: Guest[]
  /** Being decorated. */
  cake: Cake | null
  /** Oldest first. */
  cakes: Cake[]
  cakeCount: number
  welcomed: number
  recent: Guest[]
  max: number
  streak: number
  lastCount: number
}

export function emptySave(): Save {
  return {
    version: 2, order: null, table: EMPTY_TABLE, rung: false, party: [], cake: null, cakes: [], cakeCount: 0,
    welcomed: 0, recent: [], max: FIRST_MAX, streak: 0, lastCount: 0,
  }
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
const isGuest = (v: unknown): v is Guest => GUESTS.includes(v as Guest)
const isTreat = (v: unknown): v is Treat => TREATS.includes(v as Treat)
const isPart = (v: unknown): v is number => typeof v === 'number' && v >= 0 && v <= 1
const list = <T,>(v: unknown, is: (item: unknown) => item is T): T[] => (Array.isArray(v) ? v.filter(is) : [])

function readCounts(raw: unknown): Counts | null {
  if (!isRecord(raw)) return null
  const counts: Counts = {}
  for (const treat of TREATS) {
    const n = raw[treat]
    if (isCount(n) && n > 0) counts[treat] = n
  }
  const total = totalOf(counts)
  return total > 0 && total <= COUNT_MAX ? counts : null
}

function readOrder(raw: unknown): Order | null {
  if (!isRecord(raw) || !ORDER_KINDS.includes(raw.kind as OrderKind)) return null
  const kind = raw.kind as OrderKind
  const guests = list(raw.guests, isGuest)
  const wants = readCounts(raw.wants)
  const asked = readCounts(raw.asked)
  if (!wants || !asked || guests.length !== (kind === 'copycat' || kind === 'twins' ? 2 : 1)) return null
  // Sharing needs an even number of one single treat.
  if (kind === 'twins' && (treatsIn(wants).length !== 1 || totalOf(wants) % 2 !== 0)) return null
  if (kind === 'copycat' && treatsIn(wants).length !== 1) return null
  return { kind, guests, wants, asked }
}

function readTable(raw: unknown, order: Order): Table {
  const fresh = setTable(order)
  if (!isRecord(raw) || !Array.isArray(raw.plates)) return fresh
  const plates: Table['plates'] = [list(raw.plates[0], isTreat).slice(0, PLATE_MAX), list(raw.plates[1], isTreat).slice(0, PLATE_MAX)]
  if (order.kind !== 'twins') return { ...fresh, plates: [plates[0], []] }
  const [treat] = treatsIn(order.wants)
  const pile = isCount(raw.pile) ? raw.pile : 0
  // None of what the twins share may get lost, or it could never be even.
  if (plates.flat().some((t) => t !== treat) || plates.flat().length + pile !== fresh.pile) return fresh
  return { plates, pile, last: raw.last === 1 ? 1 : 0 }
}

/** What has become of the toppings of version 1. */
const REPLACED: Record<string, ToppingId> = {
  strawberry: 'strawberry', grape: 'blueberry', star: 'cookie', flower: 'cream', heart: 'macaron', ribbon: 'orange', crown: 'cream', rainbow: 'macaron',
}

function readTopping(raw: unknown, old: boolean): Topping[] {
  if (!isRecord(raw) || !isPart(raw.x) || !isPart(raw.y)) return []
  const id = old ? REPLACED[raw.id as string] : TOPPINGS.find((t) => t === raw.id)
  return id ? [{ id, ...(old ? fromCake(raw.x, raw.y) : { x: raw.x, y: raw.y }) }] : []
}

function readCake(raw: unknown, old: boolean): Cake[] {
  if (!isRecord(raw)) return []
  return [{
    guests: list(raw.guests, isGuest).slice(0, PARTY_SIZE),
    color: CAKE_COLORS.find((c) => c === raw.color) ?? (CAKE_COLORS[0] satisfies CakeColor),
    toppings: (Array.isArray(raw.toppings) ? raw.toppings : []).flatMap((t) => readTopping(t, old)).slice(0, TOPPINGS_MAX),
  }]
}

/** Reads the save piece by piece: a damaged part goes back to its initial state without
 * taking the rest (above all, the cakes) with it. */
export function loadSave(): Save {
  const save = emptySave()
  const raw = readJson(SAVE_KEY)
  if (!isRecord(raw)) return save
  const old = raw.version !== 2
  if (Array.isArray(raw.cakes)) save.cakes = raw.cakes.flatMap((cake) => readCake(cake, old)).slice(-CAKES_MAX)
  save.cakeCount = Math.max(isCount(raw.cakeCount) ? raw.cakeCount : 0, save.cakes.length)
  save.cake = readCake(raw.cake, old)[0] ?? null
  // Three guests mean cake; without it, a new party begins.
  save.party = list(raw.party, isGuest).slice(0, PARTY_SIZE)
  if (save.party.length === PARTY_SIZE && !save.cake) save.party = []
  if (isCount(raw.welcomed)) save.welcomed = raw.welcomed
  save.recent = list(raw.recent, isGuest).slice(-RECENT_MAX)
  if (!old && isCount(raw.max) && raw.max >= MIN_MAX && raw.max <= COUNT_MAX) save.max = raw.max
  if (!old && Number.isInteger(raw.streak) && Math.abs(raw.streak as number) < 3) save.streak = raw.streak as number
  if (isCount(raw.lastCount)) save.lastCount = raw.lastCount
  save.order = save.cake ? null : readOrder(raw.order)
  if (save.order) {
    save.table = readTable(raw.table, save.order)
    save.rung = raw.rung === true
  }
  return save
}
