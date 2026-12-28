import { useEffect, useState } from 'react'
import type { Category } from '../domain/types'
import type { DictionaryKey } from '../i18n/dictionary'
import { CATEGORY_META } from '../domain/categoryMeta'
import { useI18n } from '../i18n/I18nContext'
import { speak, type SpeechLang } from '../lib/tts'
import { getContext } from '../lib/sfx'
import { CharacterIntroButton } from '../components/characters/CharacterIntroButton'
import { CharacterPortrait } from '../components/characters/CharacterPortrait'
import { characterThemes } from '../components/characters/characterThemes'
import { LanguageToggle } from '../components/LanguageToggle'

interface HomeScreenProps {
  onSelectCategory: (category: Category) => void
  onOpenEnglishEntry: () => void
  onOpenMojiEntry: () => void
  onOpenKanjiEntry: () => void
  onOpenParentGate: () => void
}

// English is shown as a single combined card/portrait on the home screen (see
// GamePickScreen) rather than three — englishListening and englishSentence are dropped
// from every home-screen list and englishSpelling stands in as the shared slot, relabeled
// below. Likewise ひらがな/カタカナ/アルファベット collapse to one "もじ" card (see
// MojiEntryScreen) — katakana/alphabet are dropped and hiragana stands in as the shared
// slot, relabeled the same way. sudoku and missingOperandAddition/missingOperandSubtraction
// are also dropped — each is among another category's pictures
// instead (see GamePickScreen.tsx), not its own home-screen card.
//
// shapes is temporarily dropped too (2026-09-29, at the user's request) — its content
// quality isn't where it needs to be yet, so it's hidden from Home while that gets sorted
// out. Nothing else about the feature (types, questionGenerators/shapes.ts, ShapeIcon,
// QuizScreen wiring, tests) was touched — remove this line to bring it back.
const HOME_CATEGORY_META = CATEGORY_META.filter(
  (c) =>
    c.category !== 'englishListening' &&
    c.category !== 'englishSentence' &&
    c.category !== 'katakana' &&
    c.category !== 'alphabet' &&
    c.category !== 'sudoku' &&
    c.category !== 'missingOperandAddition' &&
    c.category !== 'missingOperandSubtraction' &&
    c.category !== 'shapes' &&
    c.category !== 'kanji2',
)

// Shown (and spoken by momo) on the first Home of each app visit only — not every time the
// child comes back from a quiz.
let greetedThisVisit = false

function greetingFor(hour: number): { key: DictionaryKey; cacheKey: string } {
  if (hour >= 4 && hour < 11) return { key: 'greetMorning', cacheKey: 'greeting-morning' }
  if (hour >= 11 && hour < 17) return { key: 'greetDay', cacheKey: 'greeting-day' }
  return { key: 'greetEvening', cacheKey: 'greeting-evening' }
}

export function HomeScreen({
  onSelectCategory,
  onOpenEnglishEntry,
  onOpenMojiEntry,
  onOpenKanjiEntry,
  onOpenParentGate,
}: HomeScreenProps) {
  const { t, lang } = useI18n()
  const [greeting] = useState<{ key: DictionaryKey; cacheKey: string } | null>(() =>
    greetedThisVisit ? null : greetingFor(new Date().getHours()),
  )
  useEffect(() => {
    if (!greeting) return
    greetedThisVisit = true
    let alive = true
    const say = () => {
      if (!alive) return
      const speechLang: SpeechLang = lang === 'ja' ? 'ja-JP' : 'en-US'
      speak(t(greeting.key), speechLang, characterThemes.addition.voiceProfile, lang === 'ja' ? greeting.cacheKey : undefined)
    }
    // Speak right away if this browser already allows sound; otherwise right after the
    // first touch — unless that touch took the child off Home (then it's not said at all).
    const ctx = getContext()
    let pending: ReturnType<typeof setTimeout> | null = null
    const onFirstTouch = () => {
      window.removeEventListener('pointerup', onFirstTouch, true)
      pending = setTimeout(say, 200)
    }
    if (ctx?.state === 'running') say()
    else window.addEventListener('pointerup', onFirstTouch, true)
    return () => {
      alive = false
      window.removeEventListener('pointerup', onFirstTouch, true)
      if (pending) clearTimeout(pending)
    }
    // once per mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Every few seconds one card's mascot hops and waves, so Home feels alive without
  // anything big moving at once.
  const [wavingIndex, setWavingIndex] = useState<number | null>(null)
  useEffect(() => {
    const id = setInterval(() => {
      setWavingIndex((prev) => {
        let next = Math.floor(Math.random() * HOME_CATEGORY_META.length)
        if (next === prev) next = (next + 1) % HOME_CATEGORY_META.length
        return next
      })
    }, 3200)
    return () => clearInterval(id)
  }, [])

  return (
    <div className="screen">
      <div className="top-bar top-bar-home">
        <h1 className="app-title">{t('appTitle')}</h1>
        <div className="top-bar-controls">
          <LanguageToggle />
          <button
            type="button"
            className="icon-button icon-button-small"
            aria-label={t('settingsLabel')}
            onClick={onOpenParentGate}
          >
            ⚙️
          </button>
        </div>
      </div>

      <div className="home-hello">
        <CharacterIntroButton category="addition" size={120} />
        <p className="home-greeting">{t(greeting?.key ?? 'homeSubtitle')}</p>
      </div>

      <div className="category-grid">
        {HOME_CATEGORY_META.map(({ category, symbol, labelKey }, i) => (
          <button
            key={category}
            type="button"
            className="category-card"
            onClick={() =>
              category === 'englishSpelling'
                ? onOpenEnglishEntry()
                : category === 'hiragana'
                  ? onOpenMojiEntry()
                  : category === 'kanji'
                    ? onOpenKanjiEntry()
                    : onSelectCategory(category)
            }
          >
            <span className={`category-card-figure ${wavingIndex === i ? 'is-waving' : ''}`.trim()}>
              <CharacterPortrait theme={characterThemes[category]} mood="happy" size={120} phase={i * 0.53} />
              <span
                className="category-symbol"
                style={{ background: characterThemes[category].colorMain, color: characterThemes[category].colorMainDark }}
              >
                {symbol}
              </span>
            </span>
            <span className="category-label">
              {t(category === 'englishSpelling' ? 'categoryEnglish' : category === 'hiragana' ? 'categoryMoji' : labelKey)}
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}
