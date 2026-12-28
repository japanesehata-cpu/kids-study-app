import {
  featuredPick,
  GAME_PICKS,
  isQuizPick,
  MAIN_CATEGORY,
  type GamePick,
  type PickSubject,
} from '../domain/gamePicks'
import type { KanjiGrade } from '../domain/kanjiBank'
import { getLevelDescriptionKey, getSudokuClassicLevelDescriptionKey } from '../domain/levelDescriptions'
import type { Category, ProgressState } from '../domain/types'
import type { DictionaryKey } from '../i18n/dictionary'
import { useI18n } from '../i18n/I18nContext'
import { CategoryHeader } from '../components/CategoryHeader'
import { GamePreview } from '../components/GamePreview'
import { ScreenTopBar } from '../components/ScreenTopBar'
import { CharacterIntroButton } from '../components/characters/CharacterIntroButton'

const GRADES: KanjiGrade[] = [1, 2]

/** What a pick is called when it isn't simply a level of its screen's own subject. */
const MODE_NAME: Partial<Record<Category | 'trace' | 'write' | 'sudokuClassic', DictionaryKey>> = {
  englishSpelling: 'englishEntryReadLabel',
  englishListening: 'englishEntryListenLabel',
  englishSentence: 'englishEntrySentenceLabel',
  missingOperandAddition: 'missingOperandButton',
  missingOperandSubtraction: 'missingOperandButton',
  sudoku: 'sudokuButton',
  trace: 'handwritingLevel1Label',
  write: 'handwritingLevel2Label',
  sudokuClassic: 'sudokuModeClassicLabel',
}

interface GamePickScreenProps {
  subject: PickSubject
  progress: ProgressState
  onPick: (pick: GamePick) => void
  /** かんじ only: which school year's picks are shown. */
  onChangeGrade: (grade: KanjiGrade) => void
  onBack: () => void
  onHome: () => void
}

/** 見本選び: the one screen between Home and a game (docs/functional-design.md 3.2). Pictures
 * of the real questions only, no words — reading a screen of level descriptions was where
 * the child stopped. */
export function GamePickScreen({ subject, progress, onPick, onChangeGrade, onBack, onHome }: GamePickScreenProps) {
  const { t } = useI18n()
  const main = MAIN_CATEGORY[subject]
  const featured = featuredPick(subject, progress)
  const isKanji = subject === 'kanji' || subject === 'kanji2'

  /** What the picture says, in words, for a screen reader. */
  function pickName(pick: GamePick): string {
    if (!isQuizPick(pick)) return t(MODE_NAME[pick.open]!)
    const { category, level, clockMode, sudokuMode } = pick
    const mode = clockMode ? (clockMode === 'setTime' ? 'clockModeSetTimeLabel' : 'clockModeReadLabel') : MODE_NAME[category]
    const description =
      sudokuMode === 'classic' ? getSudokuClassicLevelDescriptionKey(level) : getLevelDescriptionKey(category, level)
    return [mode && t(mode), description && t(description)].filter(Boolean).join(' ') || t('progressLevel', { level })
  }

  return (
    <div className="screen">
      <ScreenTopBar onBack={onBack} onHome={onHome}>
        <CategoryHeader category={main} labelKey={subject === 'english' ? 'categoryEnglish' : undefined} />
      </ScreenTopBar>

      <div className="pick-body">
        {isKanji && (
          <div className="set-size-toggle pick-toggle">
            {GRADES.map((grade) => (
              <button
                key={grade}
                type="button"
                className={`set-size-button ${(grade === 2) === (subject === 'kanji2') ? 'active' : ''}`.trim()}
                onClick={() => onChangeGrade(grade)}
              >
                {t(grade === 1 ? 'kanjiGrade1Label' : 'kanjiGrade2Label')}
              </button>
            ))}
          </div>
        )}

        <div className="pick-top">
          <CharacterIntroButton category={main} size={92} waving />
          <button
            type="button"
            className="pick-card pick-card--featured"
            aria-label={`${t('pickContinueLabel')} ${pickName(featured)}`}
            onClick={() => onPick(featured)}
          >
            <GamePreview preview={featured.preview} />
            <span className="pick-play" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d="M8 5.5v13l10.5-6.5z" />
              </svg>
            </span>
          </button>
        </div>

        <div className={`pick-grid ${subject === 'english' ? 'pick-grid--dense' : subject === 'sudokuClassic' ? 'pick-grid--single' : ''}`.trim()}>
          {GAME_PICKS[subject].map((pick, i) => (
            // The pictures never change places, so the index is their identity.
            <button key={i} type="button" className="pick-card" aria-label={pickName(pick)} onClick={() => onPick(pick)}>
              <GamePreview preview={pick.preview} />
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
