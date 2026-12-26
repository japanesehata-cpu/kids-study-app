export const AREAS = ['garden', 'farm', 'forest', 'water', 'savanna'] as const
export type Area = (typeof AREAS)[number]

export const LANGS = ['ja', 'en'] as const
export type Lang = (typeof LANGS)[number]

/** Names are written the way they usually are: those from abroad in katakana. */
const TABLE = {
  cat: ['garden', 'ねこ', 'cat'],
  dog: ['garden', 'いぬ', 'dog'],
  bee: ['garden', 'はち', 'bee'],
  rabbit: ['garden', 'うさぎ', 'rabbit'],
  chick: ['garden', 'ひよこ', 'chick'],
  pig: ['farm', 'ぶた', 'pig'],
  cow: ['farm', 'うし', 'cow'],
  goat: ['farm', 'やぎ', 'goat'],
  sheep: ['farm', 'ひつじ', 'sheep'],
  hen: ['farm', 'にわとり', 'hen'],
  bear: ['forest', 'くま', 'bear'],
  deer: ['forest', 'しか', 'deer'],
  fox: ['forest', 'きつね', 'fox'],
  owl: ['forest', 'ふくろう', 'owl'],
  panda: ['forest', 'パンダ', 'panda'],
  crab: ['water', 'かに', 'crab'],
  duck: ['water', 'あひる', 'duck'],
  frog: ['water', 'かえる', 'frog'],
  seal: ['water', 'あざらし', 'seal'],
  penguin: ['water', 'ペンギン', 'penguin'],
  tiger: ['savanna', 'とら', 'tiger'],
  zebra: ['savanna', 'しまうま', 'zebra'],
  lion: ['savanna', 'ライオン', 'lion'],
  koala: ['savanna', 'コアラ', 'koala'],
} as const satisfies Record<string, readonly [Area, string, string]>

export type Animal = keyof typeof TABLE
export const ANIMALS = Object.keys(TABLE) as Animal[]

export const areaOf = (animal: Animal): Area => TABLE[animal][0]
export const nameOf = (animal: Animal, lang: Lang): string => TABLE[animal][lang === 'ja' ? 1 : 2]
export const animalsIn = (area: Area): Animal[] => ANIMALS.filter((a) => areaOf(a) === area)

/** How often each animal has been found, by its Japanese and by its English name. */
export type Finds = Partial<Record<Animal, Record<Lang, number>>>

export const findsOf = (finds: Finds, animal: Animal, lang: Lang): number => finds[animal]?.[lang] ?? 0
export const isHome = (finds: Finds, animal: Animal): boolean => LANGS.some((lang) => findsOf(finds, animal, lang) > 0)
export const isKnown = (finds: Finds, animal: Animal): boolean => LANGS.every((lang) => findsOf(finds, animal, lang) > 0)

/** As many as must live in one area before the next one opens. */
export const OPEN_AT = 3

export function isOpen(finds: Finds, area: Area): boolean {
  const before = AREAS[AREAS.indexOf(area) - 1]
  return !before || animalsIn(before).filter((a) => isHome(finds, a)).length >= OPEN_AT
}

/** The first open area where a name is still to be found. */
export const unfinishedArea = (finds: Finds): Area | undefined =>
  AREAS.find((area) => isOpen(finds, area) && animalsIn(area).some((a) => !isKnown(finds, a)))
