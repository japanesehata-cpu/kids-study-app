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
  next: 'つぎへ',
  previousCake: 'まえの ケーキ',
  nextCake: 'つぎの ケーキ',
  wish: 'ほしいな',
  onPlate: (name: string) => `おさらの ${name}`,
  onPile: (name: string) => `おおざらの ${name}`,
  onCake: (name: string) => `ケーキの ${name}`,
}

export const TREAT_NAMES: Record<Treat, string> = { strawberry: 'いちご', lemon: 'レモン', cookie: 'クッキー', jelly: 'ゼリー', ice: 'アイス' }

export const TOPPING_NAMES: Record<ToppingId, string> = {
  strawberry: 'いちご', grape: 'ぶどう', star: 'ほし', flower: 'おはな', heart: 'ハート', ribbon: 'リボン', crown: 'かんむり', rainbow: 'にじ',
}

export const GUEST_NAMES: Record<Guest, string> = {
  rabbit: 'うさぎ', penguin: 'ペンギン', chick: 'ひよこ', bear: 'くま', owl: 'ふくろう', squirrel: 'りす',
  sheep: 'ひつじ', unicorn: 'ユニコーン', lion: 'ライオン', kitten: 'こねこ', dragon: 'ドラゴン', puppy: 'こいぬ',
  strawberryFairy: 'いちごの ようせい', mermaid: 'にんぎょひめ', sunFairy: 'おひさまの ようせい', grapeWitch: 'ぶどうの まじょ',
  starWizard: 'ほしの まほうつかい', flowerFairy: 'おはなの ようせい', bubbleFairy: 'あわの ようせい', rainbowQueen: 'にじの じょおう',
  smallPrincess: 'おひめさま', ballerina: 'バレリーナ', angel: 'てんし', shoemaker: 'くつやの こびと',
}
