import { EMPTY_TABLE, isServed, judge, setTable, type Table, type Verdict } from '../rules/bell'
import { CAKES_MAX, CAKE_COLORS, TOPPINGS_MAX, freeSpot, type ToppingId } from '../rules/cake'
import { RECENT_MAX, type Random } from '../rules/guests'
import { adapt } from '../rules/level'
import { PARTY_SIZE, makeOrder, type Order } from '../rules/orders'
import { PLATE_MAX, totalOf, treatsIn, type Treat } from '../rules/treats'
import type { Save } from './save'

/** Lets the next guest in, unless one is there already or the cake is waiting. */
export function invite(save: Save, random: Random): Save {
  if (save.order || save.cake) return save
  const { welcomed, max, lastCount, recent } = save
  const order = makeOrder({ welcomed, max, lastCount, recent, seat: save.party.length }, random)
  return { ...save, order, table: setTable(order), rung: false }
}

const withTable = (save: Save, table: Partial<Table>): Save => ({ ...save, table: { ...save.table, ...table } })
const without = (plate: Treat[], index: number) => plate.filter((_, i) => i !== index)

/** Returns the same save when the plate is full. */
export function addTreat(save: Save, treat: Treat): Save {
  const [plate, other] = save.table.plates
  if (!save.order || save.order.kind === 'twins' || plate.length >= PLATE_MAX) return save
  return withTable(save, { plates: [[...plate, treat], other] })
}

export function removeTreat(save: Save, index: number): Save {
  const [plate, other] = save.table.plates
  if (!save.order || save.order.kind === 'twins' || index >= plate.length) return save
  return withTable(save, { plates: [without(plate, index), other] })
}

/** Gives a twin one from the pile. */
export function giveTwin(save: Save, to: 0 | 1): Save {
  const { plates, pile } = save.table
  if (save.order?.kind !== 'twins' || pile === 0) return save
  const [treat] = treatsIn(save.order.wants)
  const next = plates.map((p, i) => (i === to ? [...p, treat] : p)) as Table['plates']
  return { ...save, table: { plates: next, pile: pile - 1, last: to } }
}

/** Takes one from a twin: back to the pile, or on to the other twin. */
export function takeFromTwin(save: Save, from: 0 | 1, toOther: boolean): Save {
  const { plates, pile } = save.table
  if (save.order?.kind !== 'twins' || plates[from].length === 0) return save
  const rest = plates.map((p, i) => (i === from ? p.slice(1) : p)) as Table['plates']
  const back = withTable(save, { plates: rest, pile: pile + 1 })
  return toOther ? giveTwin(back, from === 0 ? 1 : 0) : back
}

/** What the bell decided, for the screen to show. */
export interface Served {
  /** As it was before the bell. */
  order: Order
  verdict: Verdict
}

export function ringBell(save: Save): { save: Save; served: Served } | null {
  const { order } = save
  if (!order) return null
  const verdict = judge(order, save.table)
  const served = { order, verdict }
  // Only the first bell tells how well the number was understood; one rung over an empty
  // plate tells nothing.
  const level = save.rung || verdict.kind === 'empty' ? save : adapt(save, verdict.kind === 'exact')
  const next: Save = { ...save, max: level.max, streak: level.streak, rung: save.rung || verdict.kind !== 'empty' }

  if (!isServed(verdict)) {
    const { leftovers } = verdict
    if (verdict.kind === 'fewer') return { served, save: { ...next, order: { ...order, wants: verdict.remaining }, table: EMPTY_TABLE } }
    if (leftovers.length > 0) {
      return { served, save: withTable(next, { plates: [save.table.plates[0].filter((t) => !leftovers.includes(t)), []] }) }
    }
    return { served, save: next }
  }

  const party = [...save.party, order.guests[0]]
  const done: Save = {
    ...next,
    order: null,
    table: EMPTY_TABLE,
    rung: false,
    party,
    welcomed: save.welcomed + 1,
    recent: [...save.recent, order.guests[0]].slice(-RECENT_MAX),
    lastCount: totalOf(order.asked),
  }
  if (party.length >= PARTY_SIZE) {
    done.cake = { guests: party, color: CAKE_COLORS[save.cakeCount % CAKE_COLORS.length], toppings: [] }
    done.party = []
  }
  return { served, save: done }
}

/** Without a place, it goes to a free spot. */
export function addTopping(save: Save, id: ToppingId, at?: { x: number; y: number }): Save {
  const { cake } = save
  if (!cake || cake.toppings.length >= TOPPINGS_MAX) return save
  return { ...save, cake: { ...cake, toppings: [...cake.toppings, { id, ...(at ?? freeSpot(cake.toppings)) }] } }
}

/** Without a place, it is taken off. */
export function moveTopping(save: Save, index: number, at: { x: number; y: number } | null): Save {
  const { cake } = save
  if (!cake) return save
  const toppings = cake.toppings.flatMap((t, i) => (i !== index ? [t] : at ? [{ ...t, ...at }] : []))
  return { ...save, cake: { ...cake, toppings } }
}

export function finishCake(save: Save): Save {
  if (!save.cake) return save
  return { ...save, cake: null, cakes: [...save.cakes, save.cake].slice(-CAKES_MAX), cakeCount: save.cakeCount + 1 }
}
