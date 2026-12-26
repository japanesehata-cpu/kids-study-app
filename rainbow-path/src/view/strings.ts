import type { Island } from '../rules/islands'

export const S = {
  app: 'にじの みちづくり',
  voiceCredit: 'こえ VOICEVOX:四国めたん',
  play: 'あそぶ',
  islands: 'くもの しま',
  home: 'おうち',
  soundOn: 'おと あり',
  soundOff: 'おと なし',
  previousIsland: 'まえの しま',
  nextIsland: 'つぎの しま',
  piece: 'にじの かけら',
  cell: 'みち',
  go: 'いくよ',
  wish: 'あつめる ほし',
  friend: 'おともだち',
  restart: 'はじめから',
  restartQuestion: 'はじめから あそぶ？',
  restartWarning: 'しまの おともだちも みんな いなくなるよ。 もとには\u00a0もどせないよ。',
  restartCancel: 'やめる',
  restartConfirm: 'けして はじめる',
}

export const ISLAND_NAMES: Record<Island, string> = {
  flower: 'おはなの しま', spring: 'いずみの しま', fruit: 'くだものの しま', sunset: 'ゆうやけの しま', star: 'ほしの しま',
}
