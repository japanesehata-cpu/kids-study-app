import { CARD_CATEGORY, CARD_LABEL, GAMES, isQuizGame, type Age, type Card, type Game } from '../domain/gamePicks'
import { getCategoryMeta } from '../domain/categoryMeta'
import { useI18n } from '../i18n/I18nContext'
import { AgeTabs } from '../components/AgeTabs'
import { CategoryHeader } from '../components/CategoryHeader'
import { GamePreview } from '../components/GamePreview'
import { ScreenTopBar } from '../components/ScreenTopBar'
import { CharacterIntroButton } from '../components/characters/CharacterIntroButton'

interface GamePickScreenProps {
  card: Card
  age: Age
  onChangeAge: (age: Age) => void
  onPick: (game: Game) => void
  onBack: () => void
  onHome: () => void
}

/** 見本選び: the one screen between Home and a game (docs/functional-design.md 3.2) — how hard,
 * by age, on top; what to play, by picture and a word or two, below. */
export function GamePickScreen({ card, age, onChangeAge, onPick, onBack, onHome }: GamePickScreenProps) {
  const { t } = useI18n()
  const category = CARD_CATEGORY[card]
  const games = GAMES[card][age]
  const columns = games.length <= 4 ? 1 : card === 'moji' ? 3 : 2

  /** もじ's pictures show which script they are for; a screen reader needs it said. */
  function scriptName(game: Game): string {
    const script = isQuizGame(game) ? game.category : game.script
    return card === 'moji' && script !== 'word' ? `${t(getCategoryMeta(script).labelKey)} ` : ''
  }

  return (
    <div className="screen">
      <ScreenTopBar onBack={onBack} onHome={onHome}>
        <CategoryHeader category={category} labelKey={CARD_LABEL[card]} />
      </ScreenTopBar>

      <div className="pick-body">
        <div className="pick-top">
          <CharacterIntroButton category={category} size={92} waving />
          <AgeTabs age={age} onChange={onChangeAge} />
        </div>

        <div className={`pick-grid pick-grid--${columns}`}>
          {games.map((game, i) => (
            // A game never changes places within its age, so the index is its identity.
            <button
              key={`${age}-${i}`}
              type="button"
              className="pick-card"
              aria-label={scriptName(game) + t(game.labelKey)}
              onClick={() => onPick(game)}
            >
              <span className="pick-picture">{game.preview && <GamePreview preview={game.preview} />}</span>
              <span className="pick-label">{t(game.labelKey)}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
