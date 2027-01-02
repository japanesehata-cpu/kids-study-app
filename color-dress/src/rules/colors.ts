/* What comes of mixing (docs/functional-design.md 3.3). Real paint would turn grey and hard to
 * tell apart, so this is a table and not a calculation. */

export const DROPS = ['red', 'blue', 'yellow', 'white'] as const
export type Drop = (typeof DROPS)[number]

/** How many drops of each kind, in the order of DROPS. */
export type Mix = readonly [red: number, blue: number, yellow: number, white: number]

/** As many drops as one part of a dress takes. */
export const DISH_SIZE = 4

export const COLORS = {
  red: { name: 'あか', hex: '#e63946' },
  rose: { name: 'こい ももいろ', hex: '#f2668b' },
  pink: { name: 'ももいろ', hex: '#f79ab8' },
  blossom: { name: 'さくらいろ', hex: '#fdd3de' },
  vermilion: { name: 'しゅいろ', hex: '#f2602c' },
  orange: { name: 'だいだいいろ', hex: '#fb9020' },
  amber: { name: 'やまぶきいろ', hex: '#fdb827' },
  coral: { name: 'さんごいろ', hex: '#fb9b85' },
  apricot: { name: 'あんずいろ', hex: '#fdc493' },
  egg: { name: 'たまごいろ', hex: '#fbcf7c' },
  yellow: { name: 'きいろ', hex: '#ffd91f' },
  lemon: { name: 'れもんいろ', hex: '#fff6ac' },
  lime: { name: 'きみどり', hex: '#9ccc34' },
  green: { name: 'みどり', hex: '#36a847' },
  teal: { name: 'あおみどり', hex: '#14908a' },
  sprout: { name: 'わかばいろ', hex: '#d2ec8c' },
  grass: { name: 'わかくさいろ', hex: '#96dc93' },
  mint: { name: 'みんといろ', hex: '#86d5c8' },
  blue: { name: 'あお', hex: '#2b62d9' },
  sky: { name: 'そらいろ', hex: '#4f9df0' },
  aqua: { name: 'みずいろ', hex: '#8ccbf7' },
  mist: { name: 'うすみずいろ', hex: '#cdeafc' },
  indigo: { name: 'あおむらさき', hex: '#4636b4' },
  purple: { name: 'むらさき', hex: '#8138ad' },
  magenta: { name: 'あかむらさき', hex: '#b02a7c' },
  violet: { name: 'すみれいろ', hex: '#8482e0' },
  lilac: { name: 'ふじいろ', hex: '#bd98e2' },
  orchid: { name: 'ぼたんいろ', hex: '#dd7cc4' },
  brown: { name: 'ちゃいろ', hex: '#85543a' },
  walnut: { name: 'くるみいろ', hex: '#c69f83' },
  white: { name: 'しろ', hex: '#fffdf8' },
} as const satisfies Record<string, { name: string; hex: string }>
export type Color = keyof typeof COLORS

/** White looks like a part without any color, so nobody asks for it and it is in no book. */
export const BOOK = (Object.keys(COLORS) as Color[]).filter((color) => color !== 'white')

/** From no white at all to more white than color. */
const PALER: Record<'red' | 'blue', readonly Color[]> = { red: ['red', 'rose', 'pink', 'blossom'], blue: ['blue', 'sky', 'aqua', 'mist'] }
/** More of the first, as much of both, more of the second; then the same three with white. */
const PAIRS = {
  redBlue: ['magenta', 'purple', 'indigo', 'orchid', 'lilac', 'violet'],
  redYellow: ['vermilion', 'orange', 'amber', 'coral', 'apricot', 'egg'],
  blueYellow: ['teal', 'green', 'lime', 'mint', 'grass', 'sprout'],
} as const satisfies Record<string, readonly Color[]>

/** The order in which the drops fell does not matter. Close proportions make the same color. */
export function colorOf([red, blue, yellow, white]: Mix): Color {
  const kinds = [red, blue, yellow].filter((n) => n > 0).length
  if (kinds === 0) return 'white'
  if (kinds === 3) return white ? 'walnut' : 'brown'
  if (kinds === 1) {
    if (yellow) return white ? 'lemon' : 'yellow'
    const strong = red + blue
    return PALER[red ? 'red' : 'blue'][white === 0 ? 0 : white < strong ? 1 : white === strong ? 2 : 3]
  }
  const [first, second, names] = yellow === 0 ? [red, blue, PAIRS.redBlue] as const : blue === 0 ? [red, yellow, PAIRS.redYellow] as const : [blue, yellow, PAIRS.blueYellow] as const
  return names[(first > second ? 0 : first === second ? 1 : 2) + (white ? 3 : 0)]
}

export const mixOf = (drops: readonly Drop[]): Mix => DROPS.map((kind) => drops.filter((drop) => drop === kind).length) as unknown as Mix
export const sizeOf = (mix: Mix): number => mix[0] + mix[1] + mix[2] + mix[3]
/** One after another, in the order of DROPS. */
export const dropsOf = (mix: Mix): Drop[] => DROPS.flatMap((drop, i) => Array.from({ length: mix[i] }, () => drop))

/** Everything that fits into one part. */
export const MIXES: readonly Mix[] = (() => {
  const counts = [0, 1, 2, 3, 4]
  const all = counts.flatMap((r) => counts.flatMap((b) => counts.flatMap((y) => counts.map((w): Mix => [r, b, y, w]))))
  return all.filter((mix) => sizeOf(mix) >= 1 && sizeOf(mix) <= DISH_SIZE)
})()
