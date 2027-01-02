import type { Friend } from '../rules/gifts'
import type { Place, Tool } from '../rules/tools'

/* Names for VoiceOver and the tests. Only the start screen shows words. */
export const S = {
  app: 'おうちへ かえろう',
  play: 'あそぶ',
  album: 'わたりかたの アルバム',
  aim: 'どうぐの つかいみちを かんがえて えらぶ あそび',
  muteNote: 'おとが でないときは マナーモードを かいじょしてください',
  home: 'おうち',
  soundOn: 'おと あり',
  soundOff: 'おと なし',
  shelf: 'どうぐの たな',
  cat: 'こねこ',
  close: 'とじる',
  unknown: 'まだ みつけていない わたりかた',
  restart: 'はじめから',
  restartQuestion: 'はじめから あそぶ？',
  restartWarning: 'もらった どうぐも アルバムも みんな きえるよ。 もとには\u00a0もどせないよ。',
  restartCancel: 'やめる',
  restartConfirm: 'けして はじめる',
}

export const TOOL_NAMES: Record<Tool, string> = {
  boat: 'ふね', ring: 'うきわ', bridge: 'はし', stairs: 'かいだん', sprout: 'まめの き', umbrella: 'かさ', slide: 'すべりだい', balloon: 'ふうせん',
}
export const FRIEND_NAMES: Record<Friend, string> = {
  chick: 'ひよこ', rabbit: 'うさぎ', puppy: 'こいぬ', bear: 'くま', squirrel: 'りす', penguin: 'ペンギン', sheep: 'ひつじ', owl: 'ふくろう', lion: 'ライオン', unicorn: 'ユニコーン', dragon: 'ドラゴン',
}
export const PLACE_NAMES: Record<Place, string> = { river: 'かわ', cliff: 'がけ', rain: 'あめ', drop: 'たかい ところ', hole: 'あな' }
export const wayName = (place: Place, tool: Tool) => `${PLACE_NAMES[place]}を ${TOOL_NAMES[tool]}で`
