import { DOWN, LEFT, RIGHT, UP, type Card, type Side } from '../rules/walk'
import type { Street } from '../rules/town'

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
  restart: 'はじめから',
  restartQuestion: 'はじめから あそぶ？',
  restartWarning: 'まちの あかりも みんな きえるよ。 もとには\u00a0もどせないよ。',
  restartCancel: 'やめる',
  restartConfirm: 'けして はじめる',
}

const SIDE_NAMES: Record<Side, string> = { [UP]: 'うえ', [RIGHT]: 'みぎ', [DOWN]: 'した', [LEFT]: 'ひだり' }
export const cardName = ({ side, steps, jump }: Card) => `${SIDE_NAMES[side]}に ${jump ? 'ジャンプ' : steps}`
export const timesName = (times: number) => `${times}かい`

export const STREET_NAMES: Record<Street, string> = {
  flower: 'おはな どおり', berry: 'いちご どおり', star: 'おほしさま どおり', sun: 'おひさま どおり', bubble: 'あわあわ どおり', castle: 'おしろ どおり',
}
