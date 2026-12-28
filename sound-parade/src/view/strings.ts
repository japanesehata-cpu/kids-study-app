import type { Friend, Instrument, Member } from '../rules/members'

export const FRIEND_NAMES: Record<Friend, string> = {
  rabbit: 'うさぎ', chick: 'ひよこ', bear: 'くま', kitten: 'こねこ', puppy: 'こいぬ', squirrel: 'りす',
  penguin: 'ペンギン', sheep: 'ひつじ', lion: 'ライオン', owl: 'ふくろう', unicorn: 'ユニコーン', dragon: 'ドラゴン',
}
export const INSTRUMENT_NAMES: Record<Instrument, string> = { drum: 'たいこ', bell: 'すず', marimba: 'もっきん', harp: 'ハープ', tambourine: 'タンバリン' }

/** Except for the start screen, these are only read out by VoiceOver: the child cannot read yet. */
export const S = {
  app: 'おとの パレード',
  aim: 'おとの かずの きまりを みつけて、つぎを かんがえる あそび',
  aimMake: 'さいごは じぶんで きまりを つくって こうしん',
  muteNote: 'おとが でないときは マナーモードを かいじょしてください',
  play: 'あそぶ',
  shelf: 'オルゴールの たな',
  home: 'おうち',
  soundOn: 'おと あり',
  soundOff: 'おと なし',
  next: 'つぎへ',
  listen: 'もういちど きく',
  answer: 'できた',
  inRow: ({ friend, instrument, count }: Member) => `れつの ${FRIEND_NAMES[friend]} ${INSTRUMENT_NAMES[instrument]} ${count}かい`,
  yourTurn: (friend: Friend) => `れつの ${FRIEND_NAMES[friend]} きみの ばん`,
  later: (friend: Friend) => `れつの ${FRIEND_NAMES[friend]} まってるよ`,
  song: (n: number) => `オルゴール ${n}`,
  restart: 'はじめから',
  restartQuestion: 'はじめから あそぶ？',
  restartWarning: 'おともだちと きょくが なくなるよ。 もとには\u00a0もどせないよ。',
  restartCancel: 'やめる',
  restartConfirm: 'けして はじめる',
}
