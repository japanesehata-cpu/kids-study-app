import type { Ingredient } from '../rules/ingredients'
import type { Species } from '../rules/friends'

/** Except for the names on the start screen, these are only read out by VoiceOver: the kitchen and
 * the castle have no words on screen, because the child cannot read yet. */
export const S = {
  app: 'まほうの スープやさん',
  play: 'あそぶ',
  castle: 'おしろ',
  home: 'おうち',
  kitchen: 'スープを つくる',
  pot: 'おなべ',
  princess: 'ココ',
  soundOn: 'おと あり',
  soundOff: 'おと なし',
  previousRoom: 'まえの へや',
  nextRoom: 'つぎの へや',
  wish: 'あいたいな',
}

export const INGREDIENT_NAMES: Record<Ingredient, string> = {
  strawberry: 'いちご',
  drop: 'しずく',
  lemon: 'レモン',
  grape: 'ぶどう',
  star: 'ほし',
  flower: 'おはな',
  bubble: 'しゃぼんだま',
  rainbow: 'にじ',
  crown: 'かんむり',
  ribbon: 'リボン',
  wings: 'はね',
  shoes: 'くつ',
}

export const SPECIES_NAMES: Record<Species, string> = {
  rabbit: 'うさぎ',
  penguin: 'ペンギン',
  chick: 'ひよこ',
  bear: 'くま',
  owl: 'ふくろう',
  squirrel: 'りす',
  sheep: 'ひつじ',
  unicorn: 'ユニコーン',
  lion: 'ライオン',
  kitten: 'こねこ',
  dragon: 'ドラゴン',
  puppy: 'こいぬ',
  strawberryFairy: 'いちごの ようせい',
  mermaid: 'にんぎょひめ',
  sunFairy: 'おひさまの ようせい',
  grapeWitch: 'ぶどうの まじょ',
  starWizard: 'ほしの まほうつかい',
  flowerFairy: 'おはなの ようせい',
  bubbleFairy: 'あわの ようせい',
  rainbowQueen: 'にじの じょおう',
  smallPrincess: 'おひめさま',
  ballerina: 'バレリーナ',
  angel: 'てんし',
  shoemaker: 'くつやの こびと',
}
