import type { Drop } from '../rules/colors'
import type { Friend } from '../rules/friends'
import type { Part } from '../rules/orders'
import type { Wearer } from '../rules/people'

/* Mostly names for VoiceOver and the tests. While playing, only the names of colors, the numbers
 * on the bottles and the points are shown. */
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
  points: 'てん',
  inARow: (n: number) => `${n}かい れんぞく`,
  ready: 'ドレスが そろったよ！',
  record: 'しんきろく！',
  best: (n: number) => `いちばん ${n}てん`,
  dance: 'おどる',
  came: (name: string) => `${name}が きたよ！`,
  restart: 'はじめから',
  restartQuestion: 'はじめから あそぶ？',
  restartWarning: 'いろの ずかんも ドレスも てんすうも みんな きえるよ。 もとには\u00a0もどせないよ。',
  restartCancel: 'やめる',
  restartConfirm: 'けして はじめる',
}

const DROP_NAMES: Record<Drop, string> = { red: 'あか', blue: 'あお', yellow: 'きいろ', white: 'しろ' }
export const PART_NAMES: Record<Part, string> = { ribbon: 'リボン', sleeves: 'そで', skirt: 'スカート' }
export const bottleName = (drop: Drop, left: number) => `${DROP_NAMES[drop]}の しずく ${left}`
export const takeName = (drop: Drop) => `${DROP_NAMES[drop]}を もどす`
export const WEARER_NAMES: Record<Wearer, string> = { coco: 'ココ', curls: 'まきげの プリンセス', bob: 'くろかみの プリンセス', braids: 'みつあみの プリンセス', buns: 'おだんごの プリンセス', waves: 'ながい かみの プリンセス' }
export const FRIEND_NAMES: Record<Friend, string> = {
  strawberryFairy: 'いちごの ようせい', flowerFairy: 'おはなの ようせい', ballerina: 'バレリーナ', bubbleFairy: 'あわの ようせい',
  shoemaker: 'くつやさん', sunFairy: 'おひさまの ようせい', mermaid: 'にんぎょひめ', grapeWitch: 'ぶどうの まじょ',
  angel: 'てんし', starWizard: 'ほしの まほうつかい', smallPrincess: 'おひめさま', rainbowQueen: 'にじの じょおう',
}
