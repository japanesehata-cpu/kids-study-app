import type { Drop } from '../rules/colors'
import type { Part } from '../rules/orders'
import type { Wearer } from '../rules/people'

/* Names for VoiceOver and the tests. While playing, only the names of colors and the numbers on
 * the bottles are shown. */
export const S = {
  app: 'プリンセスの いろまぜドレス',
  play: 'あそぶ',
  book: 'いろの ずかん',
  closet: 'ドレスの たな',
  aim: 'いろを なんてきずつ まぜるか かんがえる あそび',
  muteNote: 'おとが でないときは マナーモードを かいじょしてください',
  home: 'おうち',
  soundOn: 'おと あり',
  soundOff: 'おと なし',
  wish: 'みほん',
  dish: 'おさら',
  shelf: 'しずくの たな',
  close: 'とじる',
  before: 'まえの ドレス',
  after: 'つぎの ドレス',
  unknown: 'まだ つくっていない いろ',
  restart: 'はじめから',
  restartQuestion: 'はじめから あそぶ？',
  restartWarning: 'いろの ずかんも ドレスも みんな きえるよ。 もとには\u00a0もどせないよ。',
  restartCancel: 'やめる',
  restartConfirm: 'けして はじめる',
}

const DROP_NAMES: Record<Drop, string> = { red: 'あか', blue: 'あお', yellow: 'きいろ', white: 'しろ' }
export const PART_NAMES: Record<Part, string> = { ribbon: 'リボン', sleeves: 'そで', skirt: 'スカート' }
export const bottleName = (drop: Drop, left: number) => `${DROP_NAMES[drop]}の しずく ${left}`
export const takeName = (drop: Drop) => `${DROP_NAMES[drop]}を もどす`
export const WEARER_NAMES: Record<Wearer, string> = { coco: 'ココ', curls: 'まきげの プリンセス', bob: 'くろかみの プリンセス', braids: 'みつあみの プリンセス', buns: 'おだんごの プリンセス', waves: 'ながい かみの プリンセス' }
