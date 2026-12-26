import { describe, expect, it } from 'vitest'
import { seeded } from '../../lib/__tests__/seeded'
import type { Animal, Lang } from '../animals'
import { extend, isClear, judgeTrace, makeBoard, neighbours, pathsOf, press, type Board } from '../board'

const names = (lang: Lang, ...animals: Animal[]) => animals.map((animal) => ({ animal, lang }))
/** ね こ ぶ / う さ た / - ぎ - */
const board: Board = {
  cols: 3, rows: 3,
  cells: ['ね', 'こ', 'ぶ', 'う', 'さ', 'た', null, 'ぎ', null],
  words: [
    { animal: 'cat', lang: 'ja', path: [0, 1], found: false },
    { animal: 'pig', lang: 'ja', path: [2, 5], found: false },
    { animal: 'rabbit', lang: 'ja', path: [3, 4, 7], found: false },
  ],
}

it('joins only what lies side by side, never slantwise or around the edge', () => {
  expect(neighbours(board, 4).sort()).toEqual([1, 3, 5, 7])
  expect(neighbours(board, 2).sort()).toEqual([1, 5])
  expect(neighbours(board, 3, true)).toEqual([4, 6])
})

it('tells a name from its beginning, its middle and anything else', () => {
  expect(judgeTrace(board, [0, 1])).toEqual({ kind: 'word', index: 0 })
  expect(judgeTrace(board, [3, 4]).kind).toBe('start')
  expect(judgeTrace(board, [4, 7]).kind).toBe('part')
  expect(judgeTrace(board, [1, 0]).kind).toBe('none')
  const found = { ...board, words: board.words.map((w) => ({ ...w, found: true })) }
  expect(judgeTrace(found, [0, 1]).kind).toBe('none')
})

it('grows, steps back, and leaves out flowers and used letters', () => {
  expect(extend(board, [3], 4)).toEqual([3, 4])
  expect(extend(board, [3, 4, 7], 4)).toEqual([3, 4])
  expect(extend(board, [3], 7)).toEqual([3])
  expect(extend(board, [3], 6)).toEqual([3])
  const used = { ...board, words: board.words.map((w, i) => ({ ...w, found: i === 0 })) }
  expect(extend(used, [3], 0)).toEqual([3])
})

it('goes on from what was kept, or begins anew where a finger comes down', () => {
  expect(press(board, [3], 4)).toEqual([3, 4])
  expect(press(board, [3, 4], 3)).toEqual([3])
  expect(press(board, [3, 4], 4)).toEqual([3, 4])
  // こ and then ね spells nothing: the child begins with ね.
  expect(press(board, [1], 0)).toEqual([0])
  expect(press(board, [3, 4], 2)).toEqual([2])
  expect(press(board, [3, 4], 6)).toEqual([3, 4])
})

it('refuses a board where a name can be traced twice or a stranger hides', () => {
  expect(isClear(board)).toBe(true)
  const withCell = (cell: number, letter: string) => ({ ...board, cells: board.cells.map((c, i) => (i === cell ? letter : c)) })
  expect(isClear(withCell(8, 'さ'))).toBe(true)
  // う→さ→ぎ would work along the left edge too.
  expect(isClear(withCell(6, 'さ'))).toBe(false)
  expect(isClear({ ...board, words: board.words.slice(1) })).toBe(false)
})

it('lets a short name show inside a longer one, but nowhere else', () => {
  // Down the right side, and back along the top: both within しまうま.
  const zebra: Board = { cols: 3, rows: 2, cells: ['し', 'ま', 'う', null, null, 'ま'], words: [{ animal: 'zebra', lang: 'ja', path: [0, 1, 2, 5], found: false }] }
  expect(pathsOf(zebra, 'うま')).toHaveLength(2)
  expect(isClear(zebra)).toBe(true)
  expect(isClear({ ...zebra, cols: 4, rows: 1, cells: ['し', 'ま', 'う', 'ま'], words: [{ ...zebra.words[0], path: [0, 1, 2, 3] }] })).toBe(true)
  expect(isClear({ ...zebra, cols: 4, rows: 2, cells: ['し', 'ま', 'う', 'ま', null, null, 'ま', null], words: [{ ...zebra.words[0], path: [0, 1, 2, 3] }] })).toBe(false)
})

describe('makeBoard', () => {
  it.each([
    [names('ja', 'cat', 'dog')],
    [names('en', 'cat', 'dog', 'bee')],
    [names('ja', 'tiger', 'zebra', 'lion', 'koala')],
    [[...names('ja', 'penguin'), ...names('en', 'penguin')]],
    [names('en', 'lion', 'tiger', 'koala')],
    [names('ja', 'horse', 'donkey', 'mole')],
    [names('ja', 'zebra', 'elephant', 'giraffe')],
    [names('en', 'bear', 'elephant')],
  ])('hides %j in exactly one way, with and without decoys', (list) => {
    for (let seed = 0; seed < 30; seed++) {
      for (const ease of [{ gentle: true, decoys: false }, { gentle: false, decoys: true }]) {
        const made = makeBoard(list, ease, seeded(seed))
        for (const word of made.words) expect(pathsOf(made, word.path.map((c) => made.cells[c]).join(''))).toEqual([word.path])
        expect(new Set(made.words.flatMap((w) => w.path)).size).toBe(made.words.flatMap((w) => w.path).length)
        expect(isClear(made)).toBe(true)
      }
    }
  })
})
