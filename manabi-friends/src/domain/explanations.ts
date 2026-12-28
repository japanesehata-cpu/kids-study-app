import type { Lang } from '../i18n/dictionary'
import type { Question, ShapeId } from './types'
import { getWordById, type WordEntry, type WordSubgroup } from './wordBank'
import { getCounterById, naiveCounterReading } from './counterBank'
import { getHiraganaById } from './hiraganaBank'
import { getKatakanaById } from './katakanaBank'
import { getKanjiById } from './kanjiBank'
import { pairsFor, partnerIn } from './oppositeBank'
import { formatClockKey } from './questionGenerators/clock'

/** Group names said in the なかまはずれ explanation. Kept here as ja/en pairs like every
 * other explanation (domain may not read the dictionary's text); the なかまカード badge
 * shows the same words from the dictionary, and a test keeps the two identical. */
export const CATEGORY_LABEL: Record<WordEntry['category'], Record<Lang, string>> = {
  animal: { ja: 'どうぶつ', en: 'animals' },
  food: { ja: 'たべもの', en: 'food' },
  nature: { ja: 'しぜんの もの', en: 'nature things' },
  color: { ja: 'いろ', en: 'colors' },
  vehicle: { ja: 'のりもの', en: 'vehicles' },
  clothing: { ja: 'ふくや もちもの', en: 'things you wear' },
  household: { ja: 'いえの なかの もの', en: 'household things' },
  school: { ja: 'がっこうの どうぐ', en: 'school things' },
  weather: { ja: 'おてんき', en: 'weather' },
  bodyPart: { ja: 'からだの ぶぶん', en: 'body parts' },
  toy: { ja: 'おもちゃ', en: 'toys' },
  sport: { ja: 'スポーツ', en: 'sports' },
  instrument: { ja: 'がっき', en: 'instruments' },
  shape: { ja: 'かたち', en: 'shapes' },
  place: { ja: 'ばしょ', en: 'places' },
}

/** なかまはずれ★2's finer groups, in the plain words a child knows (not ほにゅうるい). */
export const SUBGROUP_LABEL: Record<WordSubgroup, Record<Lang, string>> = {
  mammal: { ja: 'けもの', en: 'mammals' },
  bird: { ja: 'とり', en: 'birds' },
  insect: { ja: 'むし', en: 'insects' },
  reptile: { ja: 'へびや とかげの なかま', en: 'reptiles' },
  fish: { ja: 'さかな', en: 'fish' },
  amphibian: { ja: 'かえるの なかま', en: 'amphibians' },
  fruit: { ja: 'くだもの', en: 'fruits' },
  vegetable: { ja: 'やさい', en: 'vegetables' },
  sweets: { ja: 'おかし', en: 'sweets' },
  drink: { ja: 'のみもの', en: 'drinks' },
}

/** Casual per-shape names (shapes ★1/★2/★4's `pickShape`/`pickName` answers) — kept as
 * this file's own self-contained table rather than
 * importing from i18n/dictionary.ts's shapeNameXxx keys, since every other explanation in
 * this file is a hardcoded ja/en pair, not a t() lookup. */
const SHAPE_CASUAL_LABEL: Record<ShapeId, Record<Lang, string>> = {
  circle: { ja: 'まる', en: 'circle' },
  triangle: { ja: 'さんかく', en: 'triangle' },
  rightTriangle: { ja: 'ちょっかくさんかく', en: 'right triangle' },
  square: { ja: 'せいほうけい', en: 'square' },
  rectangle: { ja: 'ながしかく', en: 'rectangle' },
  rhombus: { ja: 'ひしがた', en: 'rhombus' },
  star: { ja: 'ほし', en: 'star' },
  heart: { ja: 'ハート', en: 'heart' },
  sphere: { ja: 'ボールのかたち', en: 'ball shape' },
  cube: { ja: 'はこのかたち', en: 'box shape' },
  cylinder: { ja: 'つつのかたち', en: 'tube shape' },
  cone: { ja: 'とんがりぼうしのかたち', en: 'cone shape' },
}

/** ★5's formal-vocabulary names — keyed by the same FormalCategory tokens
 * questionGenerators/shapes.ts's FORMAL_CATEGORY produces as `answer`. */
const SHAPE_FORMAL_LABEL: Record<string, Record<Lang, string>> = {
  triangleFormal: { ja: 'さんかくけい', en: 'triangle' },
  quadrilateralFormal: { ja: 'しかくけい', en: 'quadrilateral' },
  circleFormal: { ja: 'えん', en: 'circle' },
  starFormal: { ja: 'ほしがた', en: 'star shape' },
}

/** One sentence explaining *why* the correct answer is correct, for a right and a wrong answer
 * alike — or '' when the screen already shows it (docs/functional-design.md 3.3: the finished
 * equation, the marked number), so nothing is said twice. `correct` only matters where the
 * text differs by outcome. `selectedChoice` is only read by englishSpelling/englishListening's
 * wrong-answer branch, to also name what the player actually picked. */
export function buildExplanation(
  question: Question,
  lang: Lang,
  correct = true,
  selectedChoice?: string | number,
): string {
  switch (question.category) {
    // The finished equation is on screen (QuizScreen fills in the ? and the □).
    case 'addition':
    case 'subtraction':
    case 'missingOperandAddition':
    case 'missingOperandSubtraction':
      return ''
    case 'englishSpelling':
    case 'englishListening': {
      const { word, translationJa } = question
      const correctText =
        lang === 'ja'
          ? `"${word}"は 「${translationJa}」という いみの ことばだよ。`
          : `"${word}" is the English word for this picture.`
      // Names what the player actually picked, not just the right answer — lookAndPick's
      // choices are written words and listenAndPick's are pictures (see
      // QuizScreen.tsx's renderChoiceContent), but either way a wrong choice is some OTHER
      // wordBank entry's id, so the same wordId lookup explains it in both modes.
      if (correct || typeof selectedChoice !== 'string') return correctText
      const picked = getWordById(selectedChoice)
      const wrongText =
        lang === 'ja'
          ? ` えらんだ "${picked.word}"は 「${picked.translationJa}」だよ。`
          : ` You picked "${picked.word}" instead.`
      return correctText + wrongText
    }
    case 'logic': {
      if (question.kind === 'opposite') {
        // Every meaning's pair, not just the one(s) among the choices — so a child who picked
        // やすい for たかい also sees やまが たかい ⇔ ひくい, and vice versa.
        const word = question.promptWord!
        const lines = pairsFor(word).map((p) => {
          const partner = partnerIn(p, word)
          return lang === 'ja' ? `${p.context ? `${p.context} ` : ''}${word} ⇔ ${partner}` : `${word} ⇔ ${partner}`
        })
        const answers = question.answers ?? [question.answer]
        if (answers.length > 1) {
          lines.unshift(
            correct
              ? lang === 'ja'
                ? `「${answers.join('」も「')}」も、どちらも せいかいだよ。`
                : `"${answers.join('" and "')}" are both correct.`
              : lang === 'ja'
                ? `こたえは「${answers.join('」と「')}」の ふたつ あったよ。`
                : `There were two answers: "${answers.join('" and "')}".`,
          )
        }
        return lines.join('\n')
      }
      if (question.kind === 'oddOneOut') {
        const answerEntry = getWordById(question.answer)
        const other = question.choices.filter((id) => id !== question.answer).map((id) => getWordById(id))[0]
        const answerLabel = lang === 'ja' ? answerEntry.translationJa : answerEntry.word
        // ★2: all four share a category, so name both finer groups.
        if (other && other.category === answerEntry.category && other.subgroup && answerEntry.subgroup) {
          const mainGroup = SUBGROUP_LABEL[other.subgroup][lang]
          const oddGroup = SUBGROUP_LABEL[answerEntry.subgroup][lang]
          // "かえるは かえるの なかまだよ" says nothing, so a group named after the word itself
          // is explained by what the word is not.
          if (lang === 'ja' && oddGroup.includes(answerLabel)) {
            return `ほかは みんな ${mainGroup}だけど、${answerLabel}は ${mainGroup}じゃないよ。`
          }
          return lang === 'ja'
            ? `ほかは みんな ${mainGroup}だけど、${answerLabel}は ${oddGroup}だよ。`
            : `The others are all ${mainGroup}, but ${answerLabel} is one of the ${oddGroup}.`
        }
        const mainLabel = other ? CATEGORY_LABEL[other.category][lang] : ''
        return lang === 'ja'
          ? `ほかは みんな${mainLabel}だけど、${answerLabel}だけ ちがう なかまだよ。`
          : `The others are all ${mainLabel}, but ${answerLabel} is a different kind of thing.`
      }
      if (question.kind === 'pattern') {
        const seq = question.sequence ?? []
        // The cycle is however many distinct symbols appear — each cycle repeats the same
        // symbols in the same order, so this recovers the true length (2 up to 5) instead
        // of assuming it's always 2 or 3.
        const cycleLen = new Set(seq).size
        const cycleText = seq.slice(0, cycleLen).join('')
        return lang === 'ja'
          ? `${cycleText}の くりかえしだから、つぎは ${question.answer}だよ。`
          : `The pattern repeats ${cycleText}, so next comes ${question.answer}.`
      }
      // compare: the right number is marked among the choices.
      return ''
    }
    case 'hiragana': {
      const { char, charId } = question
      const { mnemonic } = getHiraganaById(charId)
      if (!mnemonic) {
        return lang === 'ja' ? `「${char}」の おとを よく きいてね。` : `Listen carefully to how "${char}" sounds.`
      }
      return lang === 'ja'
        ? `「${char}」は 「${mnemonic}」の 「${char}」だよ。`
        : `"${char}" is the character you hear at the start of "${mnemonic}."`
    }
    case 'katakana': {
      const { char, charId } = question
      const { mnemonic } = getKatakanaById(charId)
      if (!mnemonic) {
        return lang === 'ja' ? `「${char}」の おとを よく きいてね。` : `Listen carefully to how "${char}" sounds.`
      }
      return lang === 'ja'
        ? `「${char}」は 「${mnemonic}」の 「${char}」だよ。`
        : `"${char}" is the character you hear at the start of "${mnemonic}."`
    }
    case 'kanji':
    case 'kanji2': {
      // `mnemonic` (e.g. 一's "いちご") exists purely to disambiguate TTS pronunciation
      // (see kanjiBank.ts's own comment on that field) — it was previously folded into
      // this text too ("「一」は「いち」と よむよ。「いちご」の「いち」だよ。"), which
      // read as a confusing non-sequitur to a child (why does a strawberry explain "一"?).
      // The reading alone is already the meaningful word for every grade-1 kanji this app
      // teaches (いぬ IS "dog", いち IS "one") — QuizScreen additionally shows
      // meaningJa/traceImageId's picture right next to this text when available (see its
      // feedback-banner), which is the actual "link the kanji to the real thing" the
      // reading-plus-mnemonic sentence was trying and failing to do with words alone.
      const { char, charId } = question
      const { reading } = getKanjiById(charId)
      return lang === 'ja' ? `「${char}」は 「${reading}」と よむよ。` : `"${char}" is read "${reading}."`
    }
    case 'alphabet': {
      // The letter heard is marked among the choices; a pair of cases is new to say.
      if (question.kind !== 'caseMatch') return ''
      const { promptChar, answerChar } = question
      return lang === 'ja'
        ? `「${promptChar}」と「${answerChar}」は おなじ もじだよ。`
        : `"${promptChar}" and "${answerChar}" are the same letter.`
    }
    case 'clock': {
      const { hour, minute } = question
      const label = formatClockKey(`${hour}:${minute}`, lang)
      const minuteHandNumber = minute === 0 ? 12 : minute / 5
      return lang === 'ja'
        ? `みじかい はりが${hour}、ながい はりが${minuteHandNumber}を さしているから、${label}だよ。`
        : `The short hand points to ${hour} and the long hand points to ${minuteHandNumber}, so it's ${label}.`
    }
    case 'spotDifference': {
      if (correct) return ''
      const count = question.differences.length
      return lang === 'ja' ? `ちがうところは ぜんぶで ${count}こ あったよ。` : `There were ${count} differences in total.`
    }
    case 'counting': {
      const counter = getCounterById(question.counterId)
      const answer = question.answerReading
      const naive = naiveCounterReading(counter, question.count)
      if (naive === answer) return ''
      // The sound changes with the number: name the easy mistake next to it.
      const written = `${question.count}${counter.kanji}`
      return lang === 'ja'
        ? `「${naive}」じゃなくて 「${answer}」（${written}）と いうよ。`
        : `It is "${answer}" (${written}), not "${naive}".`
    }
    case 'englishSentence': {
      // The question is spoken audio-only (no caption while answering, by design — see
      // the plan for this feature), so the explanation is also where the child first sees
      // the English sentence written out, not just hears it.
      const answerEntry = getWordById(question.correctWordId)
      return lang === 'ja'
        ? `"${question.question}" こたえは 「${answerEntry.translationJa}」だよ。`
        : `"${question.question}" The answer is ${answerEntry.word}.`
    }
    // The board itself shows how it went.
    case 'money':
    case 'sudoku':
      return ''
    case 'shapes': {
      if (question.kind === 'countSides') {
        const name = SHAPE_CASUAL_LABEL[question.shapeId as ShapeId][lang]
        return lang === 'ja' ? `「${name}」の へんは ${question.answer}ぼんだよ。` : `A ${name} has ${question.answer} sides.`
      }
      const name =
        question.nameStyle === 'formal'
          ? SHAPE_FORMAL_LABEL[question.answer][lang]
          : SHAPE_CASUAL_LABEL[question.answer as ShapeId][lang]
      return lang === 'ja' ? `これは 「${name}」だよ。` : `This is a ${name}.`
    }
  }
}
