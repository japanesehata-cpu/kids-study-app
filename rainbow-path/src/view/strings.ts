import type { Friend, Island, Ornament } from '../rules/islands'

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
  points: 'てん',
  score: (n: number) => `${n}てん`,
  arrived: 'おしろに ついたね！',
  record: 'しんきろく！',
  best: (n: number) => `いちばん ${n}てん`,
  roadPoints: 'にじの みち',
  starPoints: 'あつめた ほし',
  firstRun: '1かいで ついた！',
  inARow: (n: number) => `${n}かい れんぞく`,
  toIsland: 'しまへ',
  came: (name: string) => `${name}が きたよ！`,
  grew: (name: string) => `${name}が ふえたよ！`,
  opened: 'つぎの しまが みえたよ！',
  restart: 'はじめから',
  restartQuestion: 'はじめから あそぶ？',
  restartWarning: 'しまの おともだちも てんすうも みんな なくなるよ。 もとには\u00a0もどせないよ。',
  restartCancel: 'やめる',
  restartConfirm: 'けして はじめる',
}

export const ISLAND_NAMES: Record<Island, string> = {
  flower: 'おはなの しま', spring: 'いずみの しま', fruit: 'くだものの しま', sunset: 'ゆうやけの しま', star: 'ほしの しま',
}

export const FRIEND_NAMES: Record<Friend, string> = {
  rabbit: 'うさぎ', chick: 'ひよこ', flowerFairy: 'はなの ようせい', kitten: 'こねこ',
  penguin: 'ペンギン', puppy: 'こいぬ', bubbleFairy: 'あわの ようせい', bear: 'くま',
  squirrel: 'りす', strawberryFairy: 'いちごの ようせい', sheep: 'ひつじ', grapeWitch: 'ぶどうの まじょ',
  lion: 'ライオン', sunFairy: 'おひさまの ようせい', dragon: 'ドラゴン', smallPrincess: 'おひめさま',
  owl: 'ふくろう', starWizard: 'ほしの まほうつかい', angel: 'てんし', rainbowQueen: 'にじの じょおう',
}

export const ORNAMENT_NAMES: Record<Ornament, string> = { tulips: 'おはな', balloons: 'ふうせん', lamp: 'ほしの あかり', pinwheel: 'かざぐるま' }
