import type { Category } from '../../domain/types'
import { INTRO_KEY_BY_CATEGORY, selfIntroCacheKey } from '../../domain/selfIntro'
import { useI18n } from '../../i18n/I18nContext'
import { speak } from '../../lib/tts'
import { CharacterPortrait } from './CharacterPortrait'
import { characterThemes } from './characterThemes'

interface CharacterIntroButtonProps {
  /** Whose mascot, and which of its self-introductions (aru and peko have one per subject). */
  category: Category
  size: number
  phase?: number
  /** Hops and waves once — the cue that the mascot can be tapped. */
  waving?: boolean
  /** Extra class on the portrait, see CharacterPortrait. */
  portraitClassName?: string
}

/** A mascot that introduces itself when tapped (docs/functional-design.md 3.1). */
export function CharacterIntroButton({ category, size, phase, waving, portraitClassName }: CharacterIntroButtonProps) {
  const { t, lang } = useI18n()
  const theme = characterThemes[category]

  function introduce() {
    // Only the Japanese introductions are recorded (scripts/voice-prompts.md); English goes
    // through the browser's own TTS on every device.
    const ja = lang === 'ja'
    void speak(t(INTRO_KEY_BY_CATEGORY[category]), ja ? 'ja-JP' : 'en-US', theme.voiceProfile, ja ? selfIntroCacheKey(category) : undefined)
  }

  return (
    <button
      type="button"
      className={`character-intro-button ${waving ? 'is-waving' : ''}`.trim()}
      aria-label={t('introduceCharacterHint')}
      onClick={introduce}
    >
      <CharacterPortrait theme={theme} mood="happy" size={size} phase={phase} className={portraitClassName} />
    </button>
  )
}
