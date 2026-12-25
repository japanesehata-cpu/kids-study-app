// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { stubStorage } from '../../lib/__tests__/memoryStorage'
import { seeded } from '../../lib/__tests__/seeded'
import { totalOf, treatsIn, type Treat } from '../../rules/treats'
import { SAVE_KEY, emptySave, loadSave, writeSave, type Save } from '../save'
import { addTopping, addTreat, finishCake, giveTwin, invite, moveTopping, removeTreat, ringBell, takeFromTwin } from '../session'

let storage: Map<string, string>
beforeEach(() => {
  storage = stubStorage()
})

const plain = (count: number): Save => ({ ...emptySave(), welcomed: 1, order: { kind: 'plain', guests: ['rabbit'], wants: { strawberry: count }, asked: { strawberry: count } } })
const put = (save: Save, treat: Treat, times: number) => Array.from({ length: times }).reduce<Save>((s) => addTreat(s, treat), save)
const ring = (save: Save) => ringBell(save)!

/** Does exactly what the guest wants. */
function please(save: Save): Save {
  const { kind, wants } = save.order!
  if (kind === 'twins') {
    let next = save
    for (let i = 0; next.table.pile > 0; i++) next = giveTwin(next, (i % 2) as 0 | 1)
    return next
  }
  return treatsIn(wants).reduce((s, t) => put(s, t, wants[t]!), save)
}

describe('a party', () => {
  it('asks for what is still missing, and is content once that has come', () => {
    const first = ring(put(plain(3), 'strawberry', 2))
    expect(first.served.verdict.kind).toBe('fewer')
    expect(first.save.order).toMatchObject({ wants: { strawberry: 1 }, asked: { strawberry: 3 } })
    expect(first.save.table.plates[0]).toEqual([])
    const second = ring(put(first.save, 'strawberry', 1))
    expect(second.served.verdict.kind).toBe('exact')
    expect(second.save).toMatchObject({ order: null, party: ['rabbit'], welcomed: 2 })
  })

  it('serves nobody who gets too many, until the spare ones are taken back', () => {
    const first = ring(put(plain(3), 'strawberry', 5))
    expect(first.served.verdict).toMatchObject({ kind: 'more', spare: [3, 4] })
    expect(first.save).toMatchObject({ order: { wants: { strawberry: 3 } }, party: [], welcomed: 1, rung: true, streak: -1 })
    expect(first.save.table.plates[0]).toHaveLength(5)
    const second = ring(removeTreat(removeTreat(first.save, 4), 0))
    expect(second.served.verdict.kind).toBe('exact')
    expect(second.save.party).toEqual(['rabbit'])
  })

  it('counts only the first bell, and not one over an empty plate, towards the level', () => {
    expect(ring(plain(3)).save).toMatchObject({ rung: false, streak: 0 })
    const fewer = ring(put(plain(3), 'strawberry', 1)).save
    expect(fewer).toMatchObject({ rung: true, streak: -1 })
    expect(ring(put(fewer, 'strawberry', 2)).save.streak).toBe(-1)
  })

  it('takes seven on the plate and no more, and gives them back', () => {
    const full = put(plain(3), 'lemon', 9)
    expect(full.table.plates[0]).toHaveLength(7)
    expect(removeTreat(full, 2).table.plates[0]).toHaveLength(6)
  })

  it('goes on for a hundred parties, each with cake, and can always be pleased', () => {
    const random = seeded(11)
    let save = emptySave()
    const kinds = new Set<string>()
    for (let party = 0; party < 100; party++) {
      for (let seat = 0; seat < 3; seat++) {
        save = invite(save, random)
        kinds.add(save.order!.kind)
        // Closed and opened again in between, nothing is lost.
        writeSave(please(save))
        const { save: next, served } = ring(loadSave())
        expect(served.verdict.kind).toBe('exact')
        save = next
      }
      expect(save.cake?.guests).toHaveLength(3)
      expect(invite(save, random)).toBe(save)
      save = finishCake(addTopping(save, 'cream'))
    }
    expect(kinds).toEqual(new Set(['plain', 'greedy', 'copycat', 'twins']))
    expect(save).toMatchObject({ welcomed: 300, cakeCount: 100, max: 5, party: [] })
    expect(save.cakes).toHaveLength(60)
  })

  it('never loses a treat that twins share', () => {
    const twins: Save = { ...emptySave(), order: { kind: 'twins', guests: ['bear', 'bear'], wants: { ice: 4 }, asked: { ice: 4 } }, table: { plates: [[], []], pile: 4, last: 0 } }
    const random = seeded(5)
    let save = twins
    for (let i = 0; i < 300; i++) {
      const side = random() < 0.5 ? 0 : 1
      save = random() < 0.5 ? giveTwin(save, side) : takeFromTwin(save, side, random() < 0.5)
      expect(save.table.pile + save.table.plates.flat().length).toBe(4)
    }
  })
})

describe('the cake', () => {
  const making = { ...emptySave(), cake: { guests: [], color: 'white', toppings: [] } } as Save

  it('takes thirty toppings, moves them and lets them go', () => {
    const full = Array.from({ length: 35 }).reduce<Save>((s) => addTopping(s, 'macaron'), making)
    expect(full.cake?.toppings).toHaveLength(30)
    expect(moveTopping(full, 0, { x: 0.1, y: 0.2 }).cake?.toppings[0]).toMatchObject({ x: 0.1, y: 0.2 })
    expect(moveTopping(full, 0, null).cake?.toppings).toHaveLength(29)
  })
})

describe('the save', () => {
  const cake = { guests: ['rabbit'], color: 'pink', toppings: [{ id: 'cream', x: 0.5, y: 0.5 }] }

  it('keeps the cakes whatever else is broken', () => {
    storage.set(SAVE_KEY, JSON.stringify({ version: 2, cakes: [cake, 3], order: { kind: 'plain' }, table: 'x', max: 99, party: ['nobody'], welcomed: -1, streak: 'a' }))
    expect(loadSave()).toEqual({ ...emptySave(), cakes: [cake], cakeCount: 1 })
  })

  it('lets go of the low limit of the first version, and keeps a limit of its own', () => {
    storage.set(SAVE_KEY, JSON.stringify({ version: 1, max: 3, streak: 2, welcomed: 9 }))
    expect(loadSave()).toMatchObject({ version: 2, max: 5, streak: 0, welcomed: 9 })
    writeSave({ ...emptySave(), max: 4, streak: 1 })
    expect(loadSave()).toMatchObject({ max: 4, streak: 1 })
  })

  it('keeps the cakes of the first version, with toppings that a cake can have', () => {
    const toppings = ['strawberry', 'grape', 'star', 'flower', 'heart', 'ribbon', 'crown', 'rainbow', 'hat'].map((id) => ({ id, x: 0.5, y: 0.5 }))
    storage.set(SAVE_KEY, JSON.stringify({ version: 1, cakes: [{ ...cake, toppings }] }))
    const saved = loadSave()
    expect(saved.cakes[0].toppings.map((t) => t.id)).toEqual(['strawberry', 'blueberry', 'cookie', 'cream', 'macaron', 'orange', 'cream', 'macaron'])
    expect(saved.cakes[0].toppings[0]).toMatchObject({ x: 0.5, y: 0.37 })
    // Moved over only once.
    writeSave(saved)
    expect(loadSave()).toEqual(saved)
  })

  it('does not stop at rubbish', () => {
    storage.set(SAVE_KEY, '{')
    expect(loadSave()).toEqual(emptySave())
  })

  it('gives twins back what a broken table has lost', () => {
    const order = { kind: 'twins', guests: ['bear', 'bear'], wants: { ice: 4 }, asked: { ice: 4 } }
    storage.set(SAVE_KEY, JSON.stringify({ order, table: { plates: [['ice'], []], pile: 1 } }))
    const { table } = loadSave()
    expect(table.pile).toBe(4)
    expect(totalOf(loadSave().order!.wants)).toBe(4)
  })
})
