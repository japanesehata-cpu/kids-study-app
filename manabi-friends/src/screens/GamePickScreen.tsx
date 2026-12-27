import { featuredPick, GAME_PICKS, type GamePick, type PickSubject } from '../domain/gamePicks'
import { getLevelDescriptionKey } from '../domain/levelDescriptions'
import type { ProgressState } from '../domain/types'
import { useI18n } from '../i18n/I18nContext'
import { CategoryHeader } from '../components/CategoryHeader'
import { GamePreview } from '../components/GamePreview'
import { ScreenTopBar } from '../components/ScreenTopBar'
import { CharacterPortrait } from '../components/characters/CharacterPortrait'
import { characterThemes } from '../components/characters/characterThemes'

interface GamePickScreenProps {
  subject: PickSubject
  progress: ProgressState
  onPick: (pick: GamePick) => void
  onBack: () => void
  onHome: () => void
}

/** 見本選び: the one screen between Home and a ひきざん/ろんり quiz (docs/functional-design.md
 * 3.2). Pictures of the real questions only, no words — reading a screen of level
 * descriptions was where the child stopped. */
export function GamePickScreen({ subject, progress, onPick, onBack, onHome }: GamePickScreenProps) {
  const { t } = useI18n()
  const featured = featuredPick(subject, progress)

  /** What the picture says, in words, for a screen reader. */
  function pickName({ category, level, sudokuMode }: GamePick): string {
    if (sudokuMode === 'classic') return `${t('sudokuButton')} ${t('sudokuModeClassicLabel')}`
    const descKey = getLevelDescriptionKey(category, level)
    const prefix = category === 'sudoku' ? `${t('sudokuButton')} ` : category === 'missingOperandSubtraction' ? `${t('missingOperandButton')} ` : ''
    return prefix + (descKey ? t(descKey) : t('progressLevel', { level }))
  }

  return (
    <div className="screen">
      <ScreenTopBar onBack={onBack} onHome={onHome}>
        <CategoryHeader category={subject} />
      </ScreenTopBar>

      <div className="pick-body">
        <button
          type="button"
          className="pick-card pick-card--featured"
          aria-label={`${t('pickContinueLabel')} ${pickName(featured)}`}
          onClick={() => onPick(featured)}
        >
          <CharacterPortrait theme={characterThemes[subject]} mood="happy" size={92} />
          <GamePreview preview={featured.preview} />
          <span className="pick-play" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="M8 5.5v13l10.5-6.5z" />
            </svg>
          </span>
        </button>

        <div className="pick-grid">
          {GAME_PICKS[subject].map((pick) => (
            <button
              key={`${pick.category}-${pick.sudokuMode ?? ''}-${pick.level}`}
              type="button"
              className="pick-card"
              aria-label={pickName(pick)}
              onClick={() => onPick(pick)}
            >
              <GamePreview preview={pick.preview} />
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
