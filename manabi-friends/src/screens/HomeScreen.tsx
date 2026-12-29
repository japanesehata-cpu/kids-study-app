import { useEffect, useState } from 'react'
import type { DictionaryKey } from '../i18n/dictionary'
import { CATEGORY_META } from '../domain/categoryMeta'
import { CARD_CATEGORY, CARD_LABEL, CARDS, type Card } from '../domain/gamePicks'
import { useI18n } from '../i18n/I18nContext'
import { speak, type SpeechLang } from '../lib/tts'
import { getContext } from '../lib/sfx'
import { CharacterIntroButton } from '../components/characters/CharacterIntroButton'
import { CharacterPortrait } from '../components/characters/CharacterPortrait'
import { characterThemes } from '../components/characters/characterThemes'
import { LanguageToggle } from '../components/LanguageToggle'

interface HomeScreenProps {
  onOpenCard: (card: Card) => void
  onOpenParentGate: () => void
}

// One card may gather several categories (えいご, もじ, ろんり…): domain/gamePicks.ts says which.
// shapes has no card (2026-09-29, at the user's request): its content quality isn't where it
// needs to be yet. The rest of the feature is untouched.
const HOME_CARDS = CATEGORY_META.flatMap((meta) => {
  const card = CARDS.find((c) => CARD_CATEGORY[c] === meta.category)
  return card ? [{ ...meta, card }] : []
})

// Shown (and spoken by momo) on the first Home of each app visit only — not every time the
// child comes back from a quiz.
let greetedThisVisit = false

function greetingFor(hour: number): { key: DictionaryKey; cacheKey: string } {
  if (hour >= 4 && hour < 11) return { key: 'greetMorning', cacheKey: 'greeting-morning' }
  if (hour >= 11 && hour < 17) return { key: 'greetDay', cacheKey: 'greeting-day' }
  return { key: 'greetEvening', cacheKey: 'greeting-evening' }
}

export function HomeScreen({
  onOpenCard,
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
        let next = Math.floor(Math.random() * HOME_CARDS.length)
        if (next === prev) next = (next + 1) % HOME_CARDS.length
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
        {HOME_CARDS.map(({ card, category, symbol, labelKey }, i) => (
          <button
            key={category}
            type="button"
            className="category-card"
            onClick={() => onOpenCard(card)}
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
              {t(CARD_LABEL[card] ?? labelKey)}
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}
