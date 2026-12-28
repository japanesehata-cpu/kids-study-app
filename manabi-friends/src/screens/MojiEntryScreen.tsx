import { useI18n } from '../i18n/I18nContext'
import { CharacterIntroButton } from '../components/characters/CharacterIntroButton'
import { CategoryHeader } from '../components/CategoryHeader'
import { ScreenTopBar } from '../components/ScreenTopBar'

interface MojiEntryScreenProps {
  onSelect: (category: 'hiragana' | 'katakana' | 'alphabet') => void
  /** one step back — from here, the same as onHome since Home is the only screen that
   * opens this one, but kept for consistency with every other screen's back button pair */
  onBack: () => void
  onHome: () => void
}

/** もじ is one card on Home; this asks which of the three scripts, and each then has its own
 * 見本選び (GamePickScreen) and its own level. */
export function MojiEntryScreen({ onSelect, onBack, onHome }: MojiEntryScreenProps) {
  const { t } = useI18n()

  return (
    <div className="screen">
      <ScreenTopBar onBack={onBack} onHome={onHome}>
        <CategoryHeader category="hiragana" labelKey="categoryMoji" />
      </ScreenTopBar>

      <div className="screen-body">
        <CharacterIntroButton category="hiragana" size={150} waving portraitClassName="character-portrait--hero" />
        <p className="hint-caption">{t('introduceCharacterHint')}</p>

        <p className="subtitle">{t('mojiEntryTitle')}</p>

        <div className="level-grid mode-grid">
          <button type="button" className="level-button mode-card" onClick={() => onSelect('hiragana')}>
            <span className="mode-card-glyph" aria-hidden="true">あ</span>
            <span className="mode-card-label">{t('categoryHiragana')}</span>
          </button>
          <button type="button" className="level-button mode-card" onClick={() => onSelect('katakana')}>
            <span className="mode-card-glyph" aria-hidden="true">ア</span>
            <span className="mode-card-label">{t('categoryKatakana')}</span>
          </button>
          <button type="button" className="level-button mode-card" onClick={() => onSelect('alphabet')}>
            <span className="mode-card-glyph" aria-hidden="true">Aa</span>
            <span className="mode-card-label">{t('categoryAlphabet')}</span>
          </button>
        </div>
      </div>
    </div>
  )
}
