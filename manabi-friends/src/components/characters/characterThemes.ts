import type { Category } from '../../domain/types'
import type { VoiceProfile } from '../../lib/tts'

export interface CharacterTheme {
  id: string
  colorMain: string
  colorMainDark: string
  colorSub: string
  colorAccent: string
  colorAccentDark: string
  /** Gives each character its own vocal identity — a genuinely distinct VOICEVOX voice
   * when that engine is running, falling back to a pitch-shifted single voice otherwise. */
  voiceProfile: VoiceProfile
}

/** One themed mascot per learning category. The portrait art itself lives at
 * public/images/portraits/<id>.png (see scripts/build-portraits.py). */
const BASE_THEMES: Record<Exclude<Category, 'kanji2'>, CharacterTheme> = {
  addition: {
    id: 'momo',
    colorMain: '#ff9bc0',
    colorMainDark: '#e0688f',
    colorSub: '#fff5f8',
    colorAccent: '#ffd166',
    colorAccentDark: '#e0a83a',
    // bright, bouncy, a little quick — energetic bunny
    voiceProfile: {
      pitch: 1.35,
      rate: 1.05,
      playbackRate: 1.2,
      voicevoxSpeaker: { name: '四国めたん', style: 'ノーマル' },
      kokoroVoice: 'af_bella',
    },
  },
  subtraction: {
    id: 'sora',
    colorMain: '#7fb8f5',
    colorMainDark: '#4f8ad0',
    colorSub: '#f0f7ff',
    colorAccent: '#e8eefc',
    colorAccentDark: '#b8c8e0',
    // lower, calmer, unhurried — gentle cat
    voiceProfile: {
      pitch: 0.88,
      rate: 0.88,
      playbackRate: 0.82,
      voicevoxSpeaker: { name: '東北きりたん', style: 'ノーマル' },
      kokoroVoice: 'af_sky',
    },
  },
  // englishSpelling and englishListening are two separate entry points into the same skill
  // (see questionGenerators/englishWords.ts) — same character, same art, same voice for
  // both, just two different level-select cards with independent progress.
  englishSpelling: {
    id: 'hana',
    colorMain: '#ffd166',
    colorMainDark: '#e0a83a',
    colorSub: '#fffaf0',
    colorAccent: '#ffb08f',
    colorAccentDark: '#e07a4f',
    // high and sparkly — whimsical little fairy
    voiceProfile: {
      pitch: 1.6,
      rate: 1.0,
      playbackRate: 1.32,
      voicevoxSpeaker: { name: '雨晴はう', style: 'ノーマル' },
      // hana is literally the englishWords mascot, so give her the exact voice already
      // used for word-en-*.wav pronunciation instead of a different one.
      kokoroVoice: 'af_heart',
    },
  },
  englishListening: {
    id: 'hana',
    colorMain: '#ffd166',
    colorMainDark: '#e0a83a',
    colorSub: '#fffaf0',
    colorAccent: '#ffb08f',
    colorAccentDark: '#e07a4f',
    // high and sparkly — whimsical little fairy
    voiceProfile: {
      pitch: 1.6,
      rate: 1.0,
      playbackRate: 1.32,
      voicevoxSpeaker: { name: '雨晴はう', style: 'ノーマル' },
      // hana is literally the englishWords mascot, so give her the exact voice already
      // used for word-en-*.wav pronunciation instead of a different one.
      kokoroVoice: 'af_heart',
    },
  },
  // englishSentence is the same skill family (hana/af_heart) as englishSpelling/
  // englishListening above, just a new entry point testing full-sentence listening
  // instead of a single word.
  englishSentence: {
    id: 'hana',
    colorMain: '#ffd166',
    colorMainDark: '#e0a83a',
    colorSub: '#fffaf0',
    colorAccent: '#ffb08f',
    colorAccentDark: '#e07a4f',
    voiceProfile: {
      pitch: 1.6,
      rate: 1.0,
      playbackRate: 1.32,
      voicevoxSpeaker: { name: '雨晴はう', style: 'ノーマル' },
      kokoroVoice: 'af_heart',
    },
  },
  logic: {
    id: 'koko',
    colorMain: '#7fd9c4',
    colorMainDark: '#4fb894',
    colorSub: '#f2fffb',
    colorAccent: '#c9b8f5',
    colorAccentDark: '#9880d0',
    // even, unhurried, thoughtful — a little owl taking its time to think
    voiceProfile: {
      pitch: 1.0,
      rate: 0.9,
      playbackRate: 0.92,
      voicevoxSpeaker: { name: '冥鳴ひまり', style: 'ノーマル' },
      kokoroVoice: 'af_nicole',
    },
  },
  // sudoku is reached via a button on logic's own level-select (see LevelSelectScreen.tsx)
  // rather than the home grid — same mascot/voice as logic since it's a mode within it,
  // not a separate skill with its own character (mirrors englishListening reusing
  // englishSpelling's hana above).
  // Reached via a secondary button on addition's own level-select (see
  // LevelSelectScreen.tsx) — arithmetic's own extension, reusing momo's theme/voice
  // rather than introducing a new mascot, same reasoning as sudoku reusing koko's above.
  missingOperandAddition: {
    id: 'momo',
    colorMain: '#ff9bc0',
    colorMainDark: '#e0688f',
    colorSub: '#fff5f8',
    colorAccent: '#ffd166',
    colorAccentDark: '#e0a83a',
    voiceProfile: {
      pitch: 1.35,
      rate: 1.05,
      playbackRate: 1.2,
      voicevoxSpeaker: { name: '四国めたん', style: 'ノーマル' },
      kokoroVoice: 'af_bella',
    },
  },
  // Reached via a secondary button on subtraction's own level-select — the same
  // extension as missingOperandAddition above, but on subtraction's side, so it reuses
  // sora's theme/voice instead of momo's (previously both entry points shared momo's
  // theme, back when this was one mixed-operator category — see the split that
  // introduced missingOperandAddition/missingOperandSubtraction).
  missingOperandSubtraction: {
    id: 'sora',
    colorMain: '#7fb8f5',
    colorMainDark: '#4f8ad0',
    colorSub: '#f0f7ff',
    colorAccent: '#e8eefc',
    colorAccentDark: '#b8c8e0',
    voiceProfile: {
      pitch: 0.88,
      rate: 0.88,
      playbackRate: 0.82,
      voicevoxSpeaker: { name: '東北きりたん', style: 'ノーマル' },
      kokoroVoice: 'af_sky',
    },
  },
  sudoku: {
    id: 'koko',
    colorMain: '#7fd9c4',
    colorMainDark: '#4fb894',
    colorSub: '#f2fffb',
    colorAccent: '#c9b8f5',
    colorAccentDark: '#9880d0',
    voiceProfile: {
      pitch: 1.0,
      rate: 0.9,
      playbackRate: 0.92,
      voicevoxSpeaker: { name: '冥鳴ひまり', style: 'ノーマル' },
      kokoroVoice: 'af_nicole',
    },
  },
  hiragana: {
    id: 'yui',
    colorMain: '#c9a4e8',
    colorMainDark: '#9a72c0',
    colorSub: '#faf5ff',
    colorAccent: '#ff8f7a',
    colorAccentDark: '#e0604a',
    // warm and encouraging, slightly slower — a patient calligraphy-brush spirit
    voiceProfile: {
      pitch: 1.15,
      rate: 0.92,
      playbackRate: 1.06,
      voicevoxSpeaker: { name: '春日部つむぎ', style: 'ノーマル' },
      kokoroVoice: 'bf_emma',
    },
  },
  // A "fumi" panda character is drafted (see generate-character-portraits.mjs's
  // CHARACTERS list) but portrait generation is blocked on an expired/invalid
  // GEMINI_API_KEY (401 from the API, still failing as of the last retry) — swap this to
  // 'fumi' once that's regenerated. In the meantime this reuses aru's (alphabet's) art
  // instead of hiragana's yui: alphabet has no card of its own on the Home grid (it's
  // reached via もじ, not directly), so its portrait was otherwise sitting unused — that
  // makes it a genuinely distinct-looking placeholder rather than the previous yui reuse,
  // which put two identical faces (もじ/かんじ) side by side on Home. voiceProfile was left
  // pointing at yui's old voice through that portrait swap — a real face/voice mismatch a
  // child would notice mid-question — so this borrows aru's voice too, matching the
  // borrowed portrait (see generate-tts-cache.mjs's --only run this was paired with to
  // regenerate every affected cached kanji-*/feedback-kanji-*/result-kanji-* file).
  kanji: {
    id: 'aru',
    colorMain: '#f4a259',
    colorMainDark: '#d1793a',
    colorSub: '#fff6ec',
    colorAccent: '#6ec6ff',
    colorAccentDark: '#3f9bd9',
    voiceProfile: {
      pitch: 1.2,
      rate: 1.0,
      playbackRate: 1.05,
      voicevoxSpeaker: { name: '猫使アル', style: 'うきうき' },
      kokoroVoice: 'am_puck',
    },
  },
  katakana: {
    id: 'peko',
    colorMain: '#2ec4b6',
    colorMainDark: '#1f948a',
    colorSub: '#eafffb',
    colorAccent: '#ff9f4a',
    colorAccentDark: '#d97a2a',
    // bright and chatty — a parrot who repeats any sound it hears, fitting for a script
    // that's all about capturing foreign words
    voiceProfile: {
      pitch: 1.3,
      rate: 1.1,
      playbackRate: 1.15,
      // Switched from 満別花丸/ノーマル after a reported issue: gairaigo "ディ" (di2, e.g.
      // ディズニー) came out sounding like "リ" on that voice, even though VOICEVOX's own
      // phoneme analysis showed the text was correctly parsed as d+i — an acoustic quirk of
      // that model for this rare-in-Japanese consonant, not a text/spelling bug. Confirmed
      // by ear against a 3-way comparison (満別花丸/四国めたん/ずんだもん) on the exact same
      // phrase. Also used by spotDifference's mitsu — sharing a VOICEVOX voice across
      // characters is fine, no conflict.
      voicevoxSpeaker: { name: 'ずんだもん', style: 'ノーマル' },
      kokoroVoice: 'af_jessica',
    },
  },
  alphabet: {
    id: 'aru',
    colorMain: '#f4a259',
    colorMainDark: '#d1793a',
    colorSub: '#fff6ec',
    colorAccent: '#6ec6ff',
    colorAccentDark: '#3f9bd9',
    // playful and a little goofy — an alpaca who loves ABC blocks (its Japanese-language
    // lines are spoken in this VOICEVOX voice; the letters themselves are always spoken
    // in English via Kokoro, see src/lib/tts.ts's local-voice-server tier)
    voiceProfile: {
      pitch: 1.2,
      rate: 1.0,
      playbackRate: 1.05,
      voicevoxSpeaker: { name: '猫使アル', style: 'うきうき' },
      kokoroVoice: 'am_puck',
    },
  },
  clock: {
    id: 'toki',
    colorMain: '#e0a458',
    colorMainDark: '#b8823a',
    colorSub: '#fff8ec',
    colorAccent: '#3f9c94',
    colorAccentDark: '#2d786f',
    // steady and unhurried — a punctual little clock-keeper who never rushes
    voiceProfile: {
      pitch: 0.8,
      rate: 0.9,
      playbackRate: 0.88,
      voicevoxSpeaker: { name: '琴詠ニア', style: 'ノーマル' },
      kokoroVoice: 'bm_george',
    },
  },
  spotDifference: {
    id: 'mitsu',
    colorMain: '#4fc3a1',
    colorMainDark: '#359c7f',
    colorSub: '#eefdf8',
    colorAccent: '#e0729a',
    colorAccentDark: '#c0517a',
    // quick and curious — a keen-eyed little detective
    voiceProfile: {
      pitch: 1.45,
      rate: 1.08,
      playbackRate: 1.26,
      // no VOICEVOX voice: every line みつ says is an ElevenLabs recording (voice-prompts.md)
      kokoroVoice: 'af_kore',
    },
  },
  counting: {
    id: 'kazu',
    colorMain: '#ff8659',
    colorMainDark: '#e0603a',
    colorSub: '#fff3ec',
    colorAccent: '#ffe066',
    colorAccentDark: '#e0c23f',
    // friendly and steady — loves counting anything and everything
    voiceProfile: {
      pitch: 1.05,
      rate: 1.0,
      playbackRate: 1.0,
      voicevoxSpeaker: { name: 'もち子さん', style: 'ノーマル' },
      kokoroVoice: 'am_michael',
    },
  },
  // A dedicated "money" mascot was never drafted, and new portrait generation is blocked
  // on the same expired/invalid GEMINI_API_KEY noted on kanji's theme above (still 401 as
  // of the last retry). This used to reuse kazu's (counting's) art directly, which put two
  // identical faces (かぞえる/おかね) side by side on Home; it now reuses peko's
  // (katakana's) art instead — katakana has no card of its own on the Home grid (it's
  // reached via もじ, not directly), so its portrait was otherwise sitting unused.
  // voiceProfile was left pointing at kazu's old voice through that portrait swap — the
  // same leftover face/voice mismatch fixed on kanji's theme above — so this borrows
  // peko's voice too, matching the borrowed portrait (cached money-*/feedback-money-*/
  // prompt-money-*/result-money-* files were regenerated to match via generate-tts-
  // cache.mjs). Swap this to a dedicated mascot (portrait AND voice) once portrait
  // generation is unblocked.
  money: {
    id: 'peko',
    colorMain: '#2ec4b6',
    colorMainDark: '#1f948a',
    colorSub: '#eafffb',
    colorAccent: '#ff9f4a',
    colorAccentDark: '#d97a2a',
    voiceProfile: {
      pitch: 1.3,
      rate: 1.1,
      playbackRate: 1.15,
      voicevoxSpeaker: { name: 'ずんだもん', style: 'ノーマル' },
      kokoroVoice: 'af_jessica',
    },
  },
  // A brand-new mascot, drafted here (id 'kaku', see generate-character-portraits.mjs)
  // but not yet illustrated — GEMINI_API_KEY is still the same expired/invalid key noted
  // on kanji's/money's themes above. public/images/portraits/kaku.png is a lightweight
  // placeholder icon (plain geometric shapes, not a full character portrait) generated
  // locally so CharacterPortrait's <img> doesn't break; swap it for the real Gemini
  // portrait once that key is restored.
  shapes: {
    id: 'kaku',
    colorMain: '#7c83e8',
    colorMainDark: '#5a61c4',
    colorSub: '#f1f2ff',
    colorAccent: '#ffb84d',
    colorAccentDark: '#e0983a',
    voiceProfile: {
      pitch: 1.1,
      rate: 1.0,
      playbackRate: 1.0,
      voicevoxSpeaker: { name: '波音リツ', style: 'ノーマル' },
      kokoroVoice: 'af_nova',
    },
  },
}

// Grade-2 kanji is the same subject with the same mascot and voice — only its ★/progress
// track is separate (see types.ts's 'kanji2').
export const characterThemes: Record<Category, CharacterTheme> = { ...BASE_THEMES, kanji2: BASE_THEMES.kanji }

/** How each voice must be credited, by its own terms (the policy.md files shipped with
 * VOICEVOX): "VOICEVOX:<name>" for all but this one, whose voice actor must be named too. */
const SPECIAL_VOICE_CREDITS: Record<string, string> = { もち子さん: 'もち子(cv 明日葉よもぎ)' }

/** Every Japanese voice in the published recordings, once: ElevenLabs for the
 * self-introductions, greetings, praise and everything みつ says, VOICEVOX for the rest. ずけい is hidden and has none yet. */
export const VOICE_CREDITS: string[] = [
  'ElevenLabs（elevenlabs.io）',
  ...new Set(
    Object.entries(characterThemes)
      .filter(([category]) => category !== 'shapes')
      .flatMap(([, { voiceProfile }]) => voiceProfile.voicevoxSpeaker?.name ?? [])
      .map((name) => `VOICEVOX:${SPECIAL_VOICE_CREDITS[name] ?? name}`),
  ),
]
