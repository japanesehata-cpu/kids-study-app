import type { ToppingId } from '../rules/cake'
import type { Guest } from '../rules/guests'
import type { Treat } from '../rules/treats'

/** Except for the start screen, these are only read out by VoiceOver: the child cannot read yet. */
export const S = {
  app: 'プリンセスの おちゃかい',
  voiceCredit: 'こえ VOICEVOX:四国めたん',
  play: 'あそぶ',
  shelf: 'ケーキの たな',
  home: 'おうち',
  princess: 'ココ',
  soundOn: 'おと あり',
  soundOff: 'おと なし',
  bell: 'ベル',
  right: 'はなまる',
  next: 'つぎへ',
  previousCake: 'まえの ケーキ',
  nextCake: 'つぎの ケーキ',
  wish: 'ほしいな',
  onPlate: (name: string) => `おさらの ${name}`,
  onPile: (name: string) => `おおざらの ${name}`,
  placed: (name: string) => `おいた ${name}`,
  restart: 'はじめから',
  restartQuestion: 'はじめから あそぶ？',
  restartWarning: 'かざった ケーキも きてくれた おきゃくさんも みんな なくなるよ。 もとには\u00a0もどせないよ。',
  restartCancel: 'やめる',
  restartConfirm: 'けして はじめる',
}

export const TREAT_NAMES: Record<Treat, string> = { strawberry: 'いちご', lemon: 'レモン', cookie: 'クッキー', jelly: 'ゼリー', ice: 'アイス' }

export const TOPPING_NAMES: Record<ToppingId, string> = {
  cream: 'ホイップクリーム', strawberry: 'いちご', blueberry: 'ブルーベリー', orange: 'オレンジ', macaron: 'マカロン', cookie: 'クッキー',
  teacup: 'ティーカップ', teapot: 'ティーポット', cupcake: 'カップケーキ', vase: 'おはな',
}

export const GUEST_NAMES: Record<Guest, string> = {
  rabbit: 'うさぎ', penguin: 'ペンギン', chick: 'ひよこ', bear: 'くま', owl: 'ふくろう', squirrel: 'りす',
  sheep: 'ひつじ', unicorn: 'ユニコーン', lion: 'ライオン', kitten: 'こねこ', dragon: 'ドラゴン', puppy: 'こいぬ',
  strawberryFairy: 'いちごの ようせい', mermaid: 'にんぎょひめ', sunFairy: 'おひさまの ようせい', grapeWitch: 'ぶどうの まじょ',
  starWizard: 'ほしの まほうつかい', flowerFairy: 'おはなの ようせい', bubbleFairy: 'あわの ようせい', rainbowQueen: 'にじの じょおう',
  smallPrincess: 'おひめさま', ballerina: 'バレリーナ', angel: 'てんし', shoemaker: 'くつやの こびと',
}
