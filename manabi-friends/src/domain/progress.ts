import type {
  AnswerRecord,
  Category,
  EnglishWordQuestion,
  KanjiQuestion,
  Level,
  LevelTrack,
  ProgressState,
  Question,
  SetResult,
} from './types'
import { generateAdditionQuestion } from './questionGenerators/addition'
import { generateSubtractionQuestion } from './questionGenerators/subtraction'
import { generateEnglishSpellingQuestion, generateEnglishListeningQuestion } from './questionGenerators/englishWords'
import { generateEnglishSentenceQuestion } from './questionGenerators/englishSentence'
import { generateLogicQuestion } from './questionGenerators/logic'
import { generateHiraganaQuestion } from './questionGenerators/hiragana'
import { generateKatakanaQuestion } from './questionGenerators/katakana'
import { generateKanjiQuestion } from './questionGenerators/kanji'
import { shuffle } from '../lib/shuffle'
import { generateAlphabetQuestion } from './questionGenerators/alphabet'
import { generateClockQuestion, type ClockMode } from './questionGenerators/clock'
import { generateSpotDifferenceQuestion } from './questionGenerators/spotDifference'
import { generateCountingQuestion } from './questionGenerators/counting'
import { generateMoneyQuestion } from './questionGenerators/money'
import { generateSudokuQuestion, type SudokuMode } from './questionGenerators/sudoku'
import { generateMissingOperandQuestion } from './questionGenerators/missingOperand'
import { generateShapesQuestion } from './questionGenerators/shapes'
import { loadProgressJson, saveProgressJson } from '../lib/storage'
import { getKanjiById } from './kanjiBank'
import { getHiraganaById } from './hiraganaBank'
import { getKatakanaById } from './katakanaBank'
import { getAlphabetById } from './alphabetBank'
import { getWordById } from './wordBank'
import { getCounterById } from './counterBank'
import { getCoinById } from './moneyBank'
import { SPOT_PICTURES } from './spotPictures'

export const SET_SIZE = 10
/** Kept for the categories that still use the full 5-step scale. */
export const MAX_LEVEL: Level = 5

/** logic/alphabet/clock/spotDifference are scaled to 3 steps (★1-3, ages 4/5/6)
 * instead of the original 5 — see gamePicks.ts for which age uses which. englishSentence is only
 * 1 step (no ladder at all — a fixed vocabulary pool, not a difficulty progression; see the
 * top-of-file comment in questionGenerators/englishSentence.ts). addition/subtraction/
 * englishSpelling/englishListening/sudoku all go to
 * 5: addition/subtraction's ★4/★5 split a still-harder single-digit sum/minuend from a new
 * round-tens skill (20+30-style — see questionGenerators/{addition,subtraction}.ts, and the
 * level-redefinition discussion each level must be one consistent difficulty, never a
 * random blend); englishSpelling/englishListening's ★1-5 use the vocabulary-length bands
 * already defined in questionGenerators/englishWords.ts; sudoku's ★4/★5 add the 2x2-block
 * rule at two blank counts (see questionGenerators/sudoku.ts). hiragana's ★4 is a dedicated
 * 拗音 (youon) milestone, and katakana alone adds ★5 for 外来語表記 (gairaigo) — extended
 * katakana used only for loanword sounds, with no hiragana equivalent (see
 * questionGenerators/katakana.ts). addition/subtraction alone reach ★6 — a "teens
 * crossing into the 20s" milestone (14-19 + 1-9 for addition, mirrored for subtraction —
 * see generateTwentiesOperands in each generator), modeled on a 1st-grade worksheet. */
export const CATEGORY_MAX_LEVEL: Record<Category, Level> = {
  addition: 6,
  subtraction: 6,
  englishSpelling: 5,
  englishListening: 5,
  logic: 5,
  hiragana: 4,
  katakana: 5,
  // Full 6 steps — each ★ cumulatively unlocks one more theme (or two merged themes) of
  // the 80 grade-1 kyōiku kanji, see kanjiBank.ts/questionGenerators/kanji.ts's LEVEL_ROWS.
  kanji: 6,
  kanji2: 6,
  alphabet: 3,
  clock: 3,
  spotDifference: 5,
  // Each ★ adds more counters (questionGenerators/counting.ts): one ★ per age.
  counting: 3,
  // Real ★ ladder (unlike counting/englishSentence above): ★1-2 are single-coin
  // recognition (small coins, then the full set), ★3-5 add coin combinations to total up
  // (2 coins without 500円, then 2 coins with it, then 3 coins) — see
  // questionGenerators/money.ts's poolForLevel/coinCountForLevel.
  money: 5,
  // No ★ levels at all — see questionGenerators/englishSentence.ts's pickColorDistractors
  // comment for why the old ★1/★2 split was removed outright rather than kept. Reached
  // from えいご's 見本選び (GamePickScreen).
  englishSentence: 1,
  // Reached from ろんり's 見本選び (GamePickScreen) — an independent
  // mode with its own progress, not mixed into logic's own random question mix. Only 3
  // steps (not 5) — see BLANK_COUNT in questionGenerators/sudoku.ts for why: blank count
  // 1-4-8 gave levels 1-3 with barely any headroom (the old ★5 at 8 blanks was reported
  // too easy), and 10 blanks is the highest the brute-force generator can still produce
  // near-instantly, so there's no room for a meaningfully-distinct 4th or 5th step above it.
  sudoku: 3,
  // Reached via a secondary button on addition's/subtraction's own level-select — same
  // independent-mode pattern as sudoku above, but two separate destinations (one per
  // operator) rather than one shared destination, so a round is never a mix of both
  // operators (see questionGenerators/missingOperand.ts).
  missingOperandAddition: 2,
  missingOperandSubtraction: 2,
  // Full 6 steps, reaching real 小学2年生 content at ★6 (正方形/長方形/直角三角形の
  // 見分け) — see questionGenerators/shapes.ts's KIND_BY_LEVEL for the one-skill-per-level
  // breakdown (★1 easy name→shape, ★2 casual shape→name, ★3 count sides, ★4 solid
  // shapes, ★5 formal vocabulary, ★6 hard name→shape over confusable quadrilaterals).
  shapes: 6,
}

export function getCategoryMaxLevel(category: Category): Level {
  return CATEGORY_MAX_LEVEL[category]
}

const REVIEW_SLOTS = 3
const REVIEW_QUEUE_CAP = 12
const LEVEL_UP_THRESHOLD = 0.8
const HISTORY_LENGTH = 2

export function createInitialProgress(): ProgressState {
  return {
    addition: { level: 1, recentAccuracy: [], reviewQueue: [] },
    subtraction: { level: 1, recentAccuracy: [], reviewQueue: [] },
    englishSpelling: { level: 1, recentAccuracy: [], reviewQueue: [] },
    englishListening: { level: 1, recentAccuracy: [], reviewQueue: [] },
    logic: { level: 1, recentAccuracy: [], reviewQueue: [], ladderVersion: LOGIC_LADDER_VERSION },
    hiragana: { level: 1, recentAccuracy: [], reviewQueue: [] },
    katakana: { level: 1, recentAccuracy: [], reviewQueue: [] },
    kanji: { level: 1, recentAccuracy: [], reviewQueue: [] },
    kanji2: { level: 1, recentAccuracy: [], reviewQueue: [] },
    alphabet: { level: 1, recentAccuracy: [], reviewQueue: [] },
    clock: { level: 1, recentAccuracy: [], reviewQueue: [] },
    spotDifference: { level: 1, recentAccuracy: [], reviewQueue: [] },
    counting: { level: 1, recentAccuracy: [], reviewQueue: [] },
    money: { level: 1, recentAccuracy: [], reviewQueue: [] },
    englishSentence: { level: 1, recentAccuracy: [], reviewQueue: [] },
    sudoku: { level: 1, recentAccuracy: [], reviewQueue: [] },
    missingOperandAddition: { level: 1, recentAccuracy: [], reviewQueue: [] },
    missingOperandSubtraction: { level: 1, recentAccuracy: [], reviewQueue: [] },
    shapes: { level: 1, recentAccuracy: [], reviewQueue: [] },
  }
}

/** Drops a reviewQueue entry whose shape predates a mechanic rewrite for its category —
 * e.g. a spotDifference question saved to localStorage before it became a tap-the-board
 * game, still carrying the old choice-based fields. Replaying it as-is would crash the board instead of just
 * looking wrong, so it's safer to discard than reuse — same class of bug as addition's
 * stale showVisual field, but here the shape itself is incompatible. */
function isCompatibleShape(q: Question): boolean {
  if (q.category === 'logic' && q.kind === 'opposite') {
    return typeof q.promptWord === 'string' && Array.isArray(q.answers) && Array.isArray(q.choices)
  }
  if (q.category === 'spotDifference') {
    // Also drops boards of the earlier versions (word photos, then stickers on a background),
    // and any whose scene or spots no longer exist.
    const ids = SPOT_PICTURES.find((p) => p.id === q.scene)?.changes.map((c) => c.id)
    return (
      !!ids &&
      Array.isArray(q.repainted) &&
      Array.isArray(q.differences) &&
      q.differences.length > 0 &&
      [...q.repainted, ...q.differences].every((id) => ids.includes(id))
    )
  }
  if (q.category === 'englishSentence') {
    // Guards against a stored reviewQueue entry from before correctColorId/choiceColorIds
    // were renamed to correctWordId/choiceWordIds (see questionGenerators/
    // englishSentence.ts) — an old-shaped entry would otherwise resurface with
    // correctWordId undefined and crash getWordById downstream.
    return typeof q.correctWordId === 'string' && Array.isArray(q.choiceWordIds)
  }
  if (q.category === 'sudoku') {
    // Also guards against a stored reviewQueue entry from before `mode` was added (see
    // questionGenerators/sudoku.ts's SudokuMode) — an old-shaped entry would otherwise
    // resurface with mode undefined and be impossible to size/render correctly.
    return (
      Array.isArray(q.grid) && Array.isArray(q.solution) && Array.isArray(q.symbols) && typeof q.mode === 'string'
    )
  }
  if (q.category === 'addition' || q.category === 'subtraction') {
    // Guards against a stored reviewQueue entry from before the `operator` field was
    // added to ArithmeticQuestion (see questionGenerators/missingOperand.ts) — an
    // old-shaped entry would otherwise resurface with operator undefined and silently
    // mis-render its symbol/visual (which now switch on `operator`, not `category`).
    return typeof q.operator === 'string'
  }
  if (q.category === 'counting') {
    // Guards against a stored reviewQueue entry from before the 助数詞 redesign replaced
    // targetWordId/displayIds/count/choices with counterId/exampleWordId/choiceCounterIds
    // (see questionGenerators/counting.ts) — an old-shaped entry would otherwise resurface
    // with counterId undefined and crash getCounterById downstream. Also guards against an
    // entry from before `count` (how many copies to show) was added — an old entry would
    // resurface with count undefined and break CountingQuestionView's Array.from.
    // Also drops an entry from before the answer became the reading with the number
    // (choiceCounterIds → choiceReadings, 2+にん → ふたり).
    return (
      typeof q.counterId === 'string' &&
      Array.isArray(q.choiceReadings) &&
      typeof q.answerReading === 'string' &&
      typeof q.count === 'number'
    )
  }
  if (q.category === 'money') {
    // Guards against a stored reviewQueue entry from before the coin-collection redesign
    // replaced coinIds/answer/choices with targetAmount/paletteCoinIds (see
    // questionGenerators/money.ts) — an old-shaped entry would otherwise resurface with
    // targetAmount undefined and break MoneyBoard's tray-total arithmetic.
    return typeof q.targetAmount === 'number' && Array.isArray(q.paletteCoinIds)
  }
  return true
}

/** Content ids a saved question points at — rendering it looks every one of these up, and
 * the lookups throw for an id that no longer exists (content renamed or removed since the
 * question was saved), which used to crash the whole app to a blank screen whenever that
 * review question came up, and keep crashing on every later visit since it never left the
 * queue. */
function referencedLookups(q: Question): (() => unknown)[] {
  const ids = (list: unknown, get: (id: string) => unknown) =>
    Array.isArray(list) ? list.map((id) => () => get(id as string)) : [() => get(undefined as unknown as string)]
  switch (q.category) {
    case 'kanji':
    case 'kanji2':
      return [() => getKanjiById(q.charId), ...ids(q.choiceIds, getKanjiById)]
    case 'hiragana':
      return [() => getHiraganaById(q.charId), ...ids(q.choiceIds, getHiraganaById)]
    case 'katakana':
      return [() => getKatakanaById(q.charId), ...ids(q.choiceIds, getKatakanaById)]
    case 'alphabet':
      return [() => getAlphabetById(q.letterId)]
    case 'englishSpelling':
    case 'englishListening':
      return [() => getWordById(q.wordId), ...ids(q.choiceWordIds, getWordById)]
    case 'englishSentence':
      return [() => getWordById(q.correctWordId), ...ids(q.choiceWordIds, getWordById)]
    case 'counting':
      return [() => getCounterById(q.counterId)]
    case 'money':
      return ids(q.paletteCoinIds, getCoinById)
    default:
      return []
  }
}

function isCompatibleQuestion(q: Question): boolean {
  if (!q || typeof q !== 'object' || !isCompatibleShape(q)) return false
  try {
    for (const lookup of referencedLookups(q)) lookup()
    return true
  } catch {
    return false
  }
}

/** ろんり's ladder gained ★2 なかまはずれ (finer groups) in version 2, pushing pattern/
 * compare/opposite up one step. A level saved against the old ladder at ★2 or above is
 * moved up one so the child keeps playing the same kind they had reached
 * (docs/functional-design.md 3.9). */
const LOGIC_LADDER_VERSION = 2

function migrateLadder(
  category: Category,
  stored: ProgressState[Category] | undefined,
): ProgressState[Category] | undefined {
  if (category !== 'logic' || !stored || typeof stored.level !== 'number') return stored
  if ((stored.ladderVersion ?? 1) >= LOGIC_LADDER_VERSION) return stored
  const level = (stored.level >= 2 ? stored.level + 1 : stored.level) as Level
  // recentAccuracy was earned on the old level, so it must not count toward a level-up on
  // the new one.
  return { ...stored, level, recentAccuracy: stored.level >= 2 ? [] : stored.recentAccuracy, ladderVersion: LOGIC_LADDER_VERSION }
}

function sanitizeCategoryProgress(
  category: Category,
  stored: ProgressState[Category] | undefined,
  fallback: ProgressState[Category],
): ProgressState[Category] {
  stored = migrateLadder(category, stored)
  const maxLevel = CATEGORY_MAX_LEVEL[category]
  if (!stored || typeof stored.level !== 'number' || stored.level < 1 || stored.level > maxLevel) {
    return fallback
  }
  return {
    ...stored,
    reviewQueue: Array.isArray(stored.reviewQueue) ? stored.reviewQueue.filter(isCompatibleQuestion) : [],
    recent: Array.isArray(stored.recent) ? stored.recent.filter((k) => typeof k === 'string') : [],
    tracks: Object.fromEntries(
      Object.entries(stored.tracks ?? {}).filter(
        ([, t]) => Number.isInteger(t?.level) && t.level >= 1 && t.level <= maxLevel && Array.isArray(t.recentAccuracy),
      ),
    ),
  }
}

export function loadProgress(): ProgressState {
  const raw = loadProgressJson()
  if (!raw) return createInitialProgress()
  try {
    const parsed = JSON.parse(raw) as Partial<ProgressState>
    const initial = createInitialProgress()
    return {
      addition: sanitizeCategoryProgress('addition', parsed.addition, initial.addition),
      subtraction: sanitizeCategoryProgress('subtraction', parsed.subtraction, initial.subtraction),
      englishSpelling: sanitizeCategoryProgress('englishSpelling', parsed.englishSpelling, initial.englishSpelling),
      englishListening: sanitizeCategoryProgress(
        'englishListening',
        parsed.englishListening,
        initial.englishListening,
      ),
      logic: sanitizeCategoryProgress('logic', parsed.logic, initial.logic),
      hiragana: sanitizeCategoryProgress('hiragana', parsed.hiragana, initial.hiragana),
      katakana: sanitizeCategoryProgress('katakana', parsed.katakana, initial.katakana),
      kanji: sanitizeCategoryProgress('kanji', parsed.kanji, initial.kanji),
      kanji2: sanitizeCategoryProgress('kanji2', parsed.kanji2, initial.kanji2),
      alphabet: sanitizeCategoryProgress('alphabet', parsed.alphabet, initial.alphabet),
      clock: sanitizeCategoryProgress('clock', parsed.clock, initial.clock),
      spotDifference: sanitizeCategoryProgress('spotDifference', parsed.spotDifference, initial.spotDifference),
      counting: sanitizeCategoryProgress('counting', parsed.counting, initial.counting),
      money: sanitizeCategoryProgress('money', parsed.money, initial.money),
      englishSentence: sanitizeCategoryProgress('englishSentence', parsed.englishSentence, initial.englishSentence),
      sudoku: sanitizeCategoryProgress('sudoku', parsed.sudoku, initial.sudoku),
      missingOperandAddition: sanitizeCategoryProgress(
        'missingOperandAddition',
        parsed.missingOperandAddition,
        initial.missingOperandAddition,
      ),
      missingOperandSubtraction: sanitizeCategoryProgress(
        'missingOperandSubtraction',
        parsed.missingOperandSubtraction,
        initial.missingOperandSubtraction,
      ),
      shapes: sanitizeCategoryProgress('shapes', parsed.shapes, initial.shapes),
    }
  } catch {
    return createInitialProgress()
  }
}

export function persistProgress(progress: ProgressState): void {
  saveProgressJson(JSON.stringify(progress))
}

function generateFreshQuestion(
  category: Category,
  level: Level,
  clockMode?: ClockMode,
  sudokuMode?: SudokuMode,
): Question {
  switch (category) {
    case 'addition':
      return generateAdditionQuestion(level)
    case 'subtraction':
      return generateSubtractionQuestion(level)
    case 'englishSpelling':
      return generateEnglishSpellingQuestion(level)
    case 'englishListening':
      return generateEnglishListeningQuestion(level)
    case 'logic':
      return generateLogicQuestion(level)
    case 'hiragana':
      return generateHiraganaQuestion(level)
    case 'katakana':
      return generateKatakanaQuestion(level)
    case 'kanji':
      return generateKanjiQuestion(level, 1)
    case 'kanji2':
      return generateKanjiQuestion(level, 2)
    case 'alphabet':
      return generateAlphabetQuestion(level)
    case 'clock':
      return generateClockQuestion(level, clockMode)
    case 'spotDifference':
      return generateSpotDifferenceQuestion(level)
    case 'counting':
      return generateCountingQuestion(level)
    case 'money':
      return generateMoneyQuestion(level)
    case 'englishSentence':
      return generateEnglishSentenceQuestion(level)
    case 'sudoku':
      return generateSudokuQuestion(level, sudokuMode)
    case 'missingOperandAddition':
      return generateMissingOperandQuestion(level, 'addition')
    case 'missingOperandSubtraction':
      return generateMissingOperandQuestion(level, 'subtraction')
    case 'shapes':
      return generateShapesQuestion(level)
  }
}

// A plain `if (q.category === 'englishSpelling') ... if (q.category === 'englishListening')
// ...` chain doesn't fully narrow EnglishWordQuestion away afterward — TS doesn't always
// accumulate exclusions across separate checks against a multi-literal discriminant the
// way it does for a single-literal one. An explicit type predicate sidesteps that.
function isEnglishWordQuestion(q: Question): q is EnglishWordQuestion {
  return q.category === 'englishSpelling' || q.category === 'englishListening'
}

function isKanjiQuestion(q: Question): q is KanjiQuestion {
  return q.category === 'kanji' || q.category === 'kanji2'
}

export function questionSignature(q: Question): string {
  if (isEnglishWordQuestion(q)) return `word:${q.wordId}:${q.mode}`
  if (q.category === 'logic') {
    return q.kind === 'opposite' ? `logic:opposite:${q.promptWord}` : `logic:${q.kind}:${[...q.choices].sort().join(',')}`
  }
  if (q.category === 'hiragana') return `hiragana:${q.charId}`
  if (q.category === 'katakana') return `katakana:${q.charId}`
  if (isKanjiQuestion(q)) return `kanji:${q.charId}`
  if (q.category === 'alphabet') return `alphabet:${q.letterId}:${q.kind}:${q.answerChar}`
  if (q.category === 'clock') return `clock:${q.hour}:${q.minute}`
  if (q.category === 'spotDifference') return `spot:${q.scene}:${[...q.differences].sort().join(',')}`
  // ★1 has only 5 counters, so there the same one may come back with another number.
  if (q.category === 'counting') return `counting:${q.counterId}${q.level === 1 ? `:${q.count}` : ''}`
  if (q.category === 'money') {
    // ★1/★2 (single-coin targets) only have 3/6 possible distinct targetAmount values —
    // far fewer than SET_SIZE — so repeats within one round are unavoidable and fine (a
    // flashcard drill through a small deck is expected to cycle). Using `id` (always
    // unique) here means "never a duplicate" for those, letting generateQuestionSet fill
    // the round by generating fresh draws instead of stalling out at 3/6 questions and
    // returning a short set. ★3-5 (2-3 coin combinations) have plenty of distinct sums to
    // draw from, so those still dedupe by the actual target amount, for real variety.
    return q.level <= 2 ? `money:${q.id}` : `money:${q.level}:${q.targetAmount}`
  }
  if (q.category === 'englishSentence') return `sentence:${q.sentenceId}`
  if (q.category === 'sudoku') return `sudoku:${q.grid.map((row) => row.map((c) => c ?? '_').join('')).join('|')}`
  if (q.category === 'shapes') {
    // pickName/countSides: shapeId is the real distinguishing factor (the choices/answer
    // just reflect it). pickShape (shapeId unset): the prompted answer is — same small,
    // unavoidably-repeating-deck tolerance as money's single-coin ★1/★2, see above.
    return `shapes:${q.kind}:${q.shapeId ?? q.answer}`
  }
  return `${q.category}:${q.operandA}:${q.operandB}`
}

function dedupeBySignature(questions: Question[]): Question[] {
  const seen = new Set<string>()
  const result: Question[] = []
  for (const q of questions) {
    const sig = questionSignature(q)
    if (seen.has(sig)) continue
    seen.add(sig)
    result.push(q)
  }
  return result
}

/** How many recently asked questions each category remembers — comfortably more than two
 * 10-question rounds, so even a small pool (★1's 10 kanji) cycles through every item
 * before any repeats instead of re-drawing independently each round. まちがいさがし remembers
 * every scene it has, so that each is shown once before any comes back. */
const recentCap = (category: Category) => (category === 'spotDifference' ? SPOT_PICTURES.length : 40)

/** Notes a question the moment it is shown, so a round left halfway still counts. */
export function rememberAsked(question: Question, progress: ProgressState): ProgressState {
  const { category } = question
  const key = recencyKey(question)
  const recent = [...(progress[category].recent ?? []).filter((k) => k !== key), key].slice(-recentCap(category))
  return { ...progress, [category]: { ...progress[category], recent } }
}

/** Fresh candidates drawn per open slot, from which the least recently asked is kept —
 * and, if even the best of those was asked in the last round, up to MAX_CANDIDATES_PER_SLOT
 * before settling for a repeat (only reachable when the pool really is that small). */
const CANDIDATES_PER_SLOT = 12
const MAX_CANDIDATES_PER_SLOT = 60

/** What counts as "the same question" across rounds. Same as questionSignature except money
 * ★1/★2, whose signature is deliberately unique per question (see questionSignature) —
 * across rounds what matters is the amount asked — and spot-the-difference, where the same
 * scene again feels like the same question whatever differs in it. */
export function recencyKey(q: Question): string {
  if (q.category === 'money') return `money:${q.level}:${q.targetAmount}`
  if (q.category === 'spotDifference') return `spot:${q.scene}`
  return questionSignature(q)
}

/** Builds one question set at the given (manually chosen) level and size: a few review
 * items first, filled out with fresh questions.
 *
 * Each fresh slot draws several candidates and keeps the one asked least recently
 * (never-asked first), using `recent` — the category's memory of what earlier rounds
 * asked. Without it every round was an independent draw: with ★1's 10 kanji, two 5-question
 * rounds in a row shared 2.5 questions on average, which reads as "the same quiz again". */
export function generateQuestionSet(
  category: Category,
  level: Level,
  reviewQueue: Question[],
  setSize: number = SET_SIZE,
  clockMode?: ClockMode,
  sudokuMode?: SudokuMode,
  recent: string[] = [],
): Question[] {
  const reviewSlots = setSize >= 10 ? REVIEW_SLOTS : 1
  // A missed scene is not asked again: the same picture right away would push the others back.
  const reviewItems = category === 'spotDifference' ? [] : reviewQueue.slice(0, reviewSlots)
  const questions: Question[] = [...reviewItems]

  const lastAsked = new Map(recent.map((key, i) => [key, i]))
  const rank = (q: Question) => lastAsked.get(recencyKey(q)) ?? -1
  // Sudoku boards are expensive to generate (classic runs a solver) — one draw per slot is
  // enough there.
  const cheap = category !== 'sudoku'
  // The least recently seen scene is looked up rather than left to random draws, which now
  // and then missed the last unseen scene and showed one from the previous round.
  const spotScene = () => {
    const age = (scene: string) => lastAsked.get(`spot:${scene}`) ?? -1
    return shuffle(SPOT_PICTURES).reduce((a, b) => (age(b.id) < age(a.id) ? b : a))
  }
  const askedLastRound = (q: Question) => rank(q) >= recent.length - setSize

  const seen = new Set(questions.map(questionSignature))
  let guard = 0
  while (questions.length < setSize && guard < setSize * 20) {
    guard++
    let best: Question | null = null
    for (let i = 0; i < (cheap ? MAX_CANDIDATES_PER_SLOT : 1); i++) {
      if (best && i >= CANDIDATES_PER_SLOT && !askedLastRound(best)) break
      const candidate =
        category === 'spotDifference'
          ? generateSpotDifferenceQuestion(level, spotScene())
          : generateFreshQuestion(category, level, clockMode, sudokuMode)
      if (seen.has(questionSignature(candidate))) continue
      if (!best || rank(candidate) < rank(best)) best = candidate
      if (rank(best) === -1) break
    }
    if (!best) continue
    seen.add(questionSignature(best))
    lastAsked.set(recencyKey(best), recent.length + questions.length)
    questions.push(best)
  }

  // Scenes stay in turn: mixed, a round left halfway could show one again before the last new one.
  return category === 'spotDifference' ? questions : shuffle(questions)
}

function groupBySubSkill(answers: AnswerRecord[]): Record<string, { correct: number; total: number }> {
  const map: Record<string, { correct: number; total: number }> = {}
  for (const a of answers) {
    const bucket = map[a.subSkill] ?? { correct: 0, total: 0 }
    bucket.total += 1
    if (a.correct) bucket.correct += 1
    map[a.subSkill] = bucket
  }
  return map
}

/** Only meaningful when a set contains 2+ distinct sub-skills (e.g. review items from an earlier level)
 * AND those sub-skills' accuracy actually differs — if every sub-skill ties (e.g. 0% or 100% across
 * the board, common with small sample sizes), strong/weak would otherwise both resolve to the same
 * sub-skill, showing it as a "strength" and a "needs practice" item at once. In that case both come
 * back null and the result screen falls back to its neutral all-good message instead. */
function pickExtremes(
  bySubSkill: Record<string, { correct: number; total: number }>,
): { strongSubSkill: string | null; weakSubSkill: string | null } {
  const entries = Object.entries(bySubSkill)
  if (entries.length < 2) return { strongSubSkill: null, weakSubSkill: null }

  let strong: [string, number] = [entries[0][0], entries[0][1].correct / entries[0][1].total]
  let weak = strong
  for (const [subSkill, stats] of entries) {
    const rate = stats.correct / stats.total
    if (rate > strong[1]) strong = [subSkill, rate]
    if (rate < weak[1]) weak = [subSkill, rate]
  }
  if (strong[0] === weak[0]) return { strongSubSkill: null, weakSubSkill: null }
  return { strongSubSkill: strong[0], weakSubSkill: weak[0] }
}

/** The ★ to play a game at. A game new to this age starts from the category's own ★ when the
 * age uses it, otherwise from the age's easiest. */
export function trackLevel(category: Category, track: LevelTrack, progress: ProgressState): Level {
  const { tracks, level } = progress[category]
  const own = tracks?.[track.key]?.level ?? level
  return own >= track.min && own <= track.max ? own : track.min
}

/**
 * Applies the results of a set played at `playedLevel`. Two strong sets in a row of the same
 * game at the same age move that game up one ★, up to the hardest the age uses; it is never
 * moved down automatically — going easier is the child's choice of a younger age.
 */
export function applySetResult(
  category: Category,
  playedLevel: Level,
  progress: ProgressState,
  answers: AnswerRecord[],
  track: LevelTrack,
): { progress: ProgressState; result: SetResult } {
  const categoryProgress = progress[category]
  const correctCount = answers.filter((a) => a.correct).length
  const accuracy = correctCount / answers.length

  const before = categoryProgress.tracks?.[track.key]
  const baseRecentAccuracy = before?.level === playedLevel ? before.recentAccuracy : []
  const recentAccuracy = [...baseRecentAccuracy, accuracy].slice(-HISTORY_LENGTH)

  let level = playedLevel
  let nextRecentAccuracy = recentAccuracy

  if (recentAccuracy.length === HISTORY_LENGTH) {
    const allStrong = recentAccuracy.every((a) => a >= LEVEL_UP_THRESHOLD)
    if (allStrong && level < track.max) {
      level = (level + 1) as Level
      nextRecentAccuracy = []
    }
  }

  const answeredSignatures = new Set(answers.map((a) => questionSignature(a.question)))
  const stillOutstandingReview = categoryProgress.reviewQueue.filter(
    (q) => !answeredSignatures.has(questionSignature(q)),
  )
  const newlyMissed = category === 'spotDifference' ? [] : answers.filter((a) => !a.correct).map((a) => a.question)
  const reviewQueue = dedupeBySignature([...stillOutstandingReview, ...newlyMissed]).slice(
    -REVIEW_QUEUE_CAP,
  )

  const tracks = { ...categoryProgress.tracks, [track.key]: { level, recentAccuracy: nextRecentAccuracy } }

  const nextProgress: ProgressState = {
    ...progress,
    [category]: { ...categoryProgress, level, recentAccuracy: nextRecentAccuracy, reviewQueue, tracks },
  }

  const bySubSkill = groupBySubSkill(answers)
  const { strongSubSkill, weakSubSkill } = pickExtremes(bySubSkill)

  let bestStreak = 0
  let currentStreak = 0
  for (const a of answers) {
    currentStreak = a.correct ? currentStreak + 1 : 0
    bestStreak = Math.max(bestStreak, currentStreak)
  }

  return {
    progress: nextProgress,
    result: {
      category,
      answers,
      accuracy,
      strongSubSkill,
      weakSubSkill,
      bestStreak,
    },
  }
}
