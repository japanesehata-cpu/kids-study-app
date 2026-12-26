const ALL_AREAS = ['garden', 'farm', 'forest', 'water', 'bugs', 'sea', 'savanna', 'jungle', 'mountain', 'ice'] as const
export type Area = (typeof ALL_AREAS)[number]

export const LANGS = ['ja', 'en'] as const
export type Lang = (typeof LANGS)[number]

/** Names are written the way they usually are: those from abroad in katakana. None has a small
 * letter or ー, which cannot be read out on its own. */
const TABLE = {
  cat: ['garden', 'ねこ', 'cat'],
  dog: ['garden', 'いぬ', 'dog'],
  rabbit: ['garden', 'うさぎ', 'rabbit'],
  chick: ['garden', 'ひよこ', 'chick'],
  bee: ['garden', 'はち', 'bee'],
  ant: ['garden', 'あり', 'ant'],
  ladybug: ['garden', 'てんとうむし', 'ladybug'],
  mouse: ['garden', 'ねずみ', 'mouse'],
  sparrow: ['garden', 'すずめ', 'sparrow'],
  swallow: ['garden', 'つばめ', 'swallow'],
  pig: ['farm', 'ぶた', 'pig'],
  cow: ['farm', 'うし', 'cow'],
  goat: ['farm', 'やぎ', 'goat'],
  sheep: ['farm', 'ひつじ', 'sheep'],
  hen: ['farm', 'にわとり', 'hen'],
  horse: ['farm', 'うま', 'horse'],
  donkey: ['farm', 'ろば', 'donkey'],
  alpaca: ['farm', 'アルパカ', 'alpaca'],
  mole: ['farm', 'もぐら', 'mole'],
  crow: ['farm', 'からす', 'crow'],
  bear: ['forest', 'くま', 'bear'],
  deer: ['forest', 'しか', 'deer'],
  fox: ['forest', 'きつね', 'fox'],
  owl: ['forest', 'ふくろう', 'owl'],
  panda: ['forest', 'パンダ', 'panda'],
  squirrel: ['forest', 'りす', 'squirrel'],
  raccoon: ['forest', 'あらいぐま', 'raccoon'],
  wolf: ['forest', 'おおかみ', 'wolf'],
  boar: ['forest', 'いのしし', 'boar'],
  bat: ['forest', 'こうもり', 'bat'],
  duck: ['water', 'あひる', 'duck'],
  frog: ['water', 'かえる', 'frog'],
  crab: ['water', 'かに', 'crab'],
  turtle: ['water', 'かめ', 'turtle'],
  otter: ['water', 'かわうそ', 'otter'],
  crane: ['water', 'つる', 'crane'],
  flamingo: ['water', 'フラミンゴ', 'flamingo'],
  pelican: ['water', 'ペリカン', 'pelican'],
  carp: ['water', 'こい', 'carp'],
  platypus: ['water', 'カモノハシ', 'platypus'],
  beetle: ['bugs', 'かぶとむし', 'beetle'],
  mantis: ['bugs', 'かまきり', 'mantis'],
  cricket: ['bugs', 'こおろぎ', 'cricket'],
  dragonfly: ['bugs', 'とんぼ', 'dragonfly'],
  firefly: ['bugs', 'ほたる', 'firefly'],
  spider: ['bugs', 'くも', 'spider'],
  cicada: ['bugs', 'せみ', 'cicada'],
  snail: ['bugs', 'かたつむり', 'snail'],
  lizard: ['bugs', 'とかげ', 'lizard'],
  snake: ['bugs', 'へび', 'snake'],
  dolphin: ['sea', 'いるか', 'dolphin'],
  whale: ['sea', 'くじら', 'whale'],
  shark: ['sea', 'さめ', 'shark'],
  octopus: ['sea', 'たこ', 'octopus'],
  squid: ['sea', 'いか', 'squid'],
  starfish: ['sea', 'ひとで', 'starfish'],
  jellyfish: ['sea', 'くらげ', 'jellyfish'],
  shrimp: ['sea', 'えび', 'shrimp'],
  tuna: ['sea', 'まぐろ', 'tuna'],
  eel: ['sea', 'うなぎ', 'eel'],
  lion: ['savanna', 'ライオン', 'lion'],
  zebra: ['savanna', 'しまうま', 'zebra'],
  elephant: ['savanna', 'ぞう', 'elephant'],
  giraffe: ['savanna', 'キリン', 'giraffe'],
  hippo: ['savanna', 'かば', 'hippo'],
  rhino: ['savanna', 'さい', 'rhino'],
  camel: ['savanna', 'らくだ', 'camel'],
  hyena: ['savanna', 'ハイエナ', 'hyena'],
  gazelle: ['savanna', 'ガゼル', 'gazelle'],
  armadillo: ['savanna', 'アルマジロ', 'armadillo'],
  tiger: ['jungle', 'とら', 'tiger'],
  koala: ['jungle', 'コアラ', 'koala'],
  monkey: ['jungle', 'さる', 'monkey'],
  gorilla: ['jungle', 'ゴリラ', 'gorilla'],
  crocodile: ['jungle', 'わに', 'crocodile'],
  parrot: ['jungle', 'オウム', 'parrot'],
  toucan: ['jungle', 'オオハシ', 'toucan'],
  sloth: ['jungle', 'ナマケモノ', 'sloth'],
  chameleon: ['jungle', 'カメレオン', 'chameleon'],
  tapir: ['jungle', 'バク', 'tapir'],
  eagle: ['mountain', 'わし', 'eagle'],
  hawk: ['mountain', 'たか', 'hawk'],
  pigeon: ['mountain', 'はと', 'pigeon'],
  quail: ['mountain', 'うずら', 'quail'],
  badger: ['mountain', 'あなぐま', 'badger'],
  weasel: ['mountain', 'いたち', 'weasel'],
  skunk: ['mountain', 'スカンク', 'skunk'],
  porcupine: ['mountain', 'ヤマアラシ', 'porcupine'],
  llama: ['mountain', 'ラマ', 'llama'],
  chinchilla: ['mountain', 'チンチラ', 'chinchilla'],
  penguin: ['ice', 'ペンギン', 'penguin'],
  seal: ['ice', 'あざらし', 'seal'],
  walrus: ['ice', 'せいうち', 'walrus'],
  reindeer: ['ice', 'トナカイ', 'reindeer'],
  moose: ['ice', 'ヘラジカ', 'moose'],
  yak: ['ice', 'ヤク', 'yak'],
  seagull: ['ice', 'かもめ', 'seagull'],
  bison: ['ice', 'バイソン', 'bison'],
  lynx: ['ice', 'オオヤマネコ', 'lynx'],
  beluga: ['ice', 'シロイルカ', 'beluga'],
} as const satisfies Record<string, readonly [Area, string, string]>

export type Animal = keyof typeof TABLE

/** Their pictures are not ready: they move in later. */
export const COMING: readonly Animal[] = [
  'ant', 'ladybug', 'shrimp',
  'beetle', 'mantis', 'cricket', 'dragonfly', 'firefly', 'spider', 'cicada', 'snail', 'lizard', 'snake',
  'eagle', 'hawk', 'pigeon', 'quail', 'badger', 'weasel', 'skunk', 'porcupine', 'llama', 'chinchilla',
  'walrus', 'reindeer', 'moose', 'yak', 'seagull', 'bison', 'lynx', 'beluga',
]
export const ANIMALS = (Object.keys(TABLE) as Animal[]).filter((animal) => !COMING.includes(animal))

export const areaOf = (animal: Animal): Area => TABLE[animal][0]
export const nameOf = (animal: Animal, lang: Lang): string => TABLE[animal][lang === 'ja' ? 1 : 2]
export const animalsIn = (area: Area): Animal[] => ANIMALS.filter((a) => areaOf(a) === area)
export const AREAS: readonly Area[] = ALL_AREAS.filter((area) => animalsIn(area).length > 0)

/** How often each animal has been found, by its Japanese and by its English name. */
export type Finds = Partial<Record<Animal, Record<Lang, number>>>

export const findsOf = (finds: Finds, animal: Animal, lang: Lang): number => finds[animal]?.[lang] ?? 0
export const isHome = (finds: Finds, animal: Animal): boolean => LANGS.some((lang) => findsOf(finds, animal, lang) > 0)
export const isKnown = (finds: Finds, animal: Animal): boolean => LANGS.every((lang) => findsOf(finds, animal, lang) > 0)

/** As many as must live in one area before the next one opens. */
export const OPEN_AT = 3

/** An area where somebody already lives never closes, even when areas are added before it. */
export function isOpen(finds: Finds, area: Area): boolean {
  const before = AREAS[AREAS.indexOf(area) - 1]
  return !before || animalsIn(area).some((a) => isHome(finds, a)) || animalsIn(before).filter((a) => isHome(finds, a)).length >= OPEN_AT
}

/** One name lies inside the other, forwards or backwards: hidden together, a child could trace
 * the short one inside the long one. */
export const isInside = (short: string, long: string): boolean => long.includes(short) || long.includes([...short].reverse().join(''))
export const doClash = (a: Animal, b: Animal): boolean =>
  LANGS.some((lang) => isInside(nameOf(a, lang), nameOf(b, lang)) || isInside(nameOf(b, lang), nameOf(a, lang)))

/** The first open area where a name is still to be found. */
export const unfinishedArea = (finds: Finds): Area | undefined =>
  AREAS.find((area) => isOpen(finds, area) && animalsIn(area).some((a) => !isKnown(finds, a)))
