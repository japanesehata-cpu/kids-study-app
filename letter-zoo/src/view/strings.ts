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
  restart: 'はじめから',
  restartQuestion: 'はじめから あそぶ？',
  restartWarning: 'どうぶつえんの どうぶつも みんな いなくなるよ。 もとには\u00a0もどせないよ。',
  restartCancel: 'やめる',
  restartConfirm: 'けして はじめる',
}

export const AREA_NAMES: Record<Area, string> = {
  garden: 'おにわ', farm: 'まきば', forest: 'もり', water: 'みずべ', bugs: 'くさむら',
  sea: 'うみ', savanna: 'そうげん', jungle: 'ジャングル', mountain: 'やま', ice: 'こおりのくに',
}
