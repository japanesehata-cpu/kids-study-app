import { DOWN, LEFT, RIGHT, UP, type Card, type Side } from '../rules/walk'
import type { Friend, Ornament, Street } from '../rules/town'

export const S = {
  app: 'こねこの おつかい まほう',
  voiceCredit: 'こえ VOICEVOX:四国めたん',
  play: 'あそぶ',
  town: 'ひかりの まち',
  home: 'おうち',
  soundOn: 'おと あり',
  soundOff: 'おと なし',
  previousStreet: 'まえの とおり',
  nextStreet: 'つぎの とおり',
  hand: 'てふだ',
  row: 'まほうの れつ',
  empty: 'あいている ところ',
  go: 'いくよ',
  lap: 'かいめ',
  wish: 'ほしい もの',
  friend: 'おともだち',
  points: 'てん',
  score: (n: number) => `${n}てん`,
  delivered: 'とどけたね！',
  record: 'しんきろく！',
  best: (n: number) => `いちばん ${n}てん`,
  wayPoints: 'あるいた みち',
  firstRun: '1かいで ついた！',
  inARow: (n: number) => `${n}かい れんぞく`,
  toTown: 'まちへ',
  came: (name: string) => `${name}が きたよ！`,
  built: (name: string) => `${name}が できたよ！`,
  fireworks: 'はなびが あがったよ！',
  opened: 'つぎの とおりが みえたよ！',
  restart: 'はじめから',
  restartQuestion: 'はじめから あそぶ？',
  restartWarning: 'まちの あかりも てんすうも みんな きえるよ。 もとには\u00a0もどせないよ。',
  restartCancel: 'やめる',
  restartConfirm: 'けして はじめる',
}

const SIDE_NAMES: Record<Side, string> = { [UP]: 'うえ', [RIGHT]: 'みぎ', [DOWN]: 'した', [LEFT]: 'ひだり' }
export const cardName = ({ side, steps, jump }: Card) => `${SIDE_NAMES[side]}に ${jump ? 'ジャンプ' : steps}`
export const timesName = (times: number) => `${times}かい`

export const STREET_NAMES: Record<Street, string> = {
  flower: 'おはな どおり', berry: 'いちご どおり', star: 'おほしさま どおり', sun: 'おひさま どおり', bubble: 'あわあわ どおり', castle: 'おしろ どおり',
}

export const FRIEND_NAMES: Record<Friend, string> = {
  rabbit: 'うさぎ', chick: 'ひよこ', flowerFairy: 'はなの ようせい', bear: 'くま',
  puppy: 'こいぬ', squirrel: 'りす', strawberryFairy: 'いちごの ようせい', penguin: 'ペンギン',
  sheep: 'ひつじ', owl: 'ふくろう', starWizard: 'ほしの まほうつかい', grapeWitch: 'ぶどうの まじょ',
  lion: 'ライオン', dragon: 'ドラゴン', sunFairy: 'おひさまの ようせい', shoemaker: 'くつやさん',
  unicorn: 'ユニコーン', mermaid: 'にんぎょひめ', bubbleFairy: 'あわの ようせい', ballerina: 'バレリーナ',
  angel: 'てんし', rainbowQueen: 'にじの じょおう', smallPrincess: 'おひめさま', coco: 'ココ',
}

export const ORNAMENT_NAMES: Record<Ornament, string> = { lamp: 'がいとう', flowerpot: 'はなの はち', mailbox: 'ポスト', fountain: 'ふんすい' }
