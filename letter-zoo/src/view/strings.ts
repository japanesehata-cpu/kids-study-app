import type { Area } from '../rules/animals'

export const S = {
  app: 'もじもじ どうぶつえん',
  voiceCredit: 'こえ VOICEVOX:四国めたん',
  play: 'あそぶ',
  zoo: 'どうぶつえん',
  home: 'おうち',
  soundOn: 'おと あり',
  soundOff: 'おと なし',
  previousArea: 'まえの ばしょ',
  nextArea: 'つぎの ばしょ',
  hidden: 'かくれている どうぶつ',
  flower: 'はな',
  points: 'てん',
  score: (n: number) => `${n}てん`,
  wellDone: 'みんな みつけたね！',
  record: 'しんきろく！',
  best: (n: number) => `いちばん ${n}てん`,
  toZoo: 'どうぶつえんへ',
  came: (names: string[]) => `${names.join('と ')}が きたよ！`,
  opened: (area: string) => `${area}が ひらいたよ！`,
  restart: 'はじめから',
  restartQuestion: 'はじめから あそぶ？',
  restartWarning: 'どうぶつえんの どうぶつも てんすうも みんな なくなるよ。 もとには\u00a0もどせないよ。',
  restartCancel: 'やめる',
  restartConfirm: 'けして はじめる',
}

export const AREA_NAMES: Record<Area, string> = {
  garden: 'おにわ', farm: 'まきば', forest: 'もり', water: 'みずべ', bugs: 'くさむら',
  sea: 'うみ', savanna: 'そうげん', jungle: 'ジャングル', mountain: 'やま', ice: 'こおりのくに',
}
