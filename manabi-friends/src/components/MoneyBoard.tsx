import { useState, type CSSProperties, type ReactNode } from 'react'
import type { MoneyQuestion } from '../domain/types'
import { getCoinById } from '../domain/moneyBank'
import { useI18n } from '../i18n/I18nContext'
import { playFoundSfx, playIncorrectSfx } from '../lib/sfx'
import { Hearts } from './Hearts'

interface MoneyBoardProps {
  question: MoneyQuestion
  onComplete: () => void
  onFailed: () => void
  disabled: boolean
  /** Places the ハート left in the 問題文の欄, above the board itself. */
  children: (status: ReactNode, board: ReactNode) => ReactNode
}

/** Same anti-brute-force reasoning as SudokuBoard.tsx's MAX_WRONG_GUESSES — without a
 * limit, a child could just tap every coin in turn with no consequence until the tray
 * happens to land on the target. Tapping a coin that would overshoot the target counts as
 * a mistake instead of being silently blocked, so there's a real cost to guessing blind. */
const MAX_WRONG_GUESSES = 5

/** A production task, not recognition (see MoneyQuestion's own comment) — the child taps
 * coins from `paletteCoinIds` (unlimited supply each) into a payment tray until its
 * running total exactly equals `targetAmount`. Mirrors SudokuBoard.tsx's
 * select→check→wrongCount→onFailed shape, minus the "select a cell first" step (there's
 * only one tray, so tapping a coin acts on it immediately). */
/** In the board's own container units (.money-board fills the 問題カード), so coins grow
 * with the phone instead of staying 44px on a tall screen. */
const TRAY_COIN_SIZE = 'min(11cqh, 13cqw)'

/** Up to 4 coins in one row; 5〜6 as two rows of 3, each coin as large as its row allows. */
function paletteStyle(coins: number): CSSProperties {
  const perRow = coins > 4 ? 3 : coins
  return { '--per-row': perRow, '--coin-h': coins > 4 ? '17cqh' : '24cqh' } as CSSProperties
}

/** The coin alone: its photo without the square background. */
function Coin({ id, size }: { id: string; size: string }) {
  return (
    <img
      className="money-coin"
      src={`${import.meta.env.BASE_URL}images/words/${id}.png`}
      alt={id}
      draggable={false}
      style={{ width: size, height: size }}
    />
  )
}

export function MoneyBoard({ question, onComplete, onFailed, disabled, children }: MoneyBoardProps) {
  const { t } = useI18n()
  const [trayCounts, setTrayCounts] = useState<Record<string, number>>({})
  const [wrongCount, setWrongCount] = useState(0)
  const [shakeCoinId, setShakeCoinId] = useState<string | null>(null)

  const trayTotal = Object.entries(trayCounts).reduce((sum, [id, n]) => sum + getCoinById(id).value * n, 0)
  const trayEntries = Object.entries(trayCounts).flatMap(([id, n]) => Array.from({ length: n }, () => id))

  function tapCoin(coinId: string) {
    if (disabled) return
    const value = getCoinById(coinId).value
    if (trayTotal + value > question.targetAmount) {
      playIncorrectSfx()
      setShakeCoinId(coinId)
      window.setTimeout(() => setShakeCoinId((cur) => (cur === coinId ? null : cur)), 350)
      const nextWrongCount = wrongCount + 1
      setWrongCount(nextWrongCount)
      if (nextWrongCount >= MAX_WRONG_GUESSES) onFailed()
      return
    }
    const nextTotal = trayTotal + value
    setTrayCounts((cur) => ({ ...cur, [coinId]: (cur[coinId] ?? 0) + 1 }))
    if (nextTotal === question.targetAmount) {
      playFoundSfx()
      onComplete()
    } else {
      playFoundSfx()
    }
  }

  function reset() {
    if (disabled || trayTotal === 0) return
    setTrayCounts({})
  }

  const empty = trayTotal === 0
  return children(
    <Hearts wrong={wrongCount} max={MAX_WRONG_GUESSES} />,
    <div className="money-board">
      <div className="money-target">{t('moneyAmount', { amount: question.targetAmount })}</div>
      <div className="money-tray">
        {trayEntries.map((id, i) => (
          <Coin key={`${id}-${i}`} id={id} size={TRAY_COIN_SIZE} />
        ))}
      </div>
      {/* Nothing in the tray, nothing to add up or take back — but the row keeps its place. */}
      <div className={`money-tray-row ${empty ? 'is-reserved' : ''}`.trim()}>
        <p className="money-tray-total">{t('moneyAmount', { amount: trayTotal })}</p>
        <button
          type="button"
          className="money-reset-button"
          onClick={reset}
          disabled={disabled || empty}
          aria-label={t('moneyResetButton')}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 5v5h5M5.6 10a7 7 0 1 1-.6 4.6" />
          </svg>
        </button>
      </div>
      <div className="money-palette" style={paletteStyle(question.paletteCoinIds.length)}>
        {question.paletteCoinIds.map((coinId) => (
          <button
            key={coinId}
            type="button"
            className={`money-palette-item ${shakeCoinId === coinId ? 'wrong' : ''}`.trim()}
            onClick={() => tapCoin(coinId)}
            disabled={disabled}
            aria-label={coinId}
          >
            <Coin id={coinId} size="100%" />
          </button>
        ))}
      </div>
    </div>,
  )
}
