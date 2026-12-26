import type { Friend } from '../rules/friends'

/** Except for the start screen, these are only read out by VoiceOver: the child cannot read yet. */
export const S = {
  app: 'もりの かくれんぼ',
  voiceCredit: 'こえ ElevenLabs（elevenlabs.io）',
  play: 'あそぶ',
  plaza: 'もりの ひろば',
  home: 'おうち',
  soundOn: 'おと あり',
  soundOff: 'おと なし',
  next: 'つぎへ',
  previousPage: 'まえの ページ',
  nextPage: 'つぎの ページ',
  place: 'かくれている ところ',
  wanted: (name: string) => `さがす こ ${name}`,
  stranger: 'まだ あっていない こ',
  restart: 'はじめから',
  restartQuestion: 'はじめから あそぶ？',
  restartWarning: 'ひろばの おともだちが みんな いなくなるよ。 もとには\u00a0もどせないよ。',
  restartCancel: 'やめる',
  restartConfirm: 'けして はじめる',
}

export const FRIEND_NAMES: Record<Friend, string> = {
  rabbit: 'うさぎ', penguin: 'ペンギン', chick: 'ひよこ', bear: 'くま', owl: 'ふくろう', squirrel: 'りす',
  sheep: 'ひつじ', unicorn: 'ユニコーン', lion: 'ライオン', kitten: 'こねこ', dragon: 'ドラゴン', puppy: 'こいぬ',
  strawberryFairy: 'いちごの ようせい', mermaid: 'にんぎょひめ', sunFairy: 'おひさまの ようせい', grapeWitch: 'ぶどうの まじょ',
  starWizard: 'ほしの まほうつかい', flowerFairy: 'おはなの ようせい', bubbleFairy: 'あわの ようせい', rainbowQueen: 'にじの じょおう',
  smallPrincess: 'おひめさま', ballerina: 'バレリーナ', angel: 'てんし', shoemaker: 'くつやの こびと',
}
