import type { DictionaryKey } from '../i18n/dictionary'
import type { Category } from './types'

/** What each category's mascot says when tapped on Home. */
export const INTRO_KEY_BY_CATEGORY: Record<Category, DictionaryKey & `intro${string}`> = {
  addition: 'introMomo',
  subtraction: 'introSora',
  englishSpelling: 'introHana',
  englishListening: 'introHana',
  logic: 'introKoko',
  hiragana: 'introYui',
  katakana: 'introPeko',
  // kanji/money borrow aru's/peko's portrait and voice (see characterThemes.ts), so their
  // lines are spoken as those characters.
  kanji: 'introKanji',
  kanji2: 'introKanji',
  alphabet: 'introAru',
  clock: 'introToki',
  spotDifference: 'introMitsu',
  counting: 'introKazu',
  money: 'introMoney',
  englishSentence: 'introHana',
  sudoku: 'introKoko',
  missingOperandAddition: 'introMomo',
  missingOperandSubtraction: 'introSora',
  shapes: 'introKaku',
}

/** Self-introductions replaced by another take after they were published. */
const NEWER_TAKE: Record<string, string> = { peko: 'peko2', money: 'money2', aru: 'aru2' }

/** The recording of it: introMomo -> self-intro-momo. Phones keep a recording for good once
 * played, so a new take published under the same name would never be heard there: change the
 * name too, in NEWER_TAKE (docs/architecture.md 5). */
export function selfIntroCacheKey(category: Category): string {
  const name = INTRO_KEY_BY_CATEGORY[category].slice('intro'.length).toLowerCase()
  return `self-intro-${NEWER_TAKE[name] ?? name}`
}
