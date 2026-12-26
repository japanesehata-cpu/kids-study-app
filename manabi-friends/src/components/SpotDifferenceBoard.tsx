import { useState, type CSSProperties } from 'react'
import type { SpotDifferenceItem, SpotDifferenceQuestion } from '../domain/types'
import { PANEL_ASPECT_RATIO } from '../domain/questionGenerators/spotDifference'
import { SPOT_THEMES, type SpotTheme } from '../domain/spotScenes'
import { useI18n } from '../i18n/I18nContext'
import { playFoundSfx } from '../lib/sfx'

/** Wrong taps allowed before the round ends in failure — a flat limit across every level,
 * matching the user's ask for a consistent "3 strikes" feel rather than a per-level value. */
const MAX_WRONG_TAPS = 3

interface SpotDifferenceBoardProps {
  question: SpotDifferenceQuestion
  /** Called exactly once, the moment the last difference is found. */
  onAllFound: () => void
  /** Called exactly once, the moment the wrong-tap limit is reached. */
  onFailed: () => void
  /** True once the round is already complete (found or failed) — further taps become no-ops. */
  disabled: boolean
}

interface WrongTap {
  panel: 'left' | 'right'
  index: number
}

const SPOT_IMAGE_BASE = `${import.meta.env.BASE_URL}images/spot`

function spriteAspect(theme: SpotTheme | undefined, spriteId: string): number {
  return theme?.sprites.find((sp) => sp.id === spriteId)?.aspect ?? 1
}

/** Index used in foundIndexes / handleTap for the background difference (object
 * differences use their item index, always >= 0). */
const BG_DIFF_INDEX = -1

interface Box {
  /** The middle of it, and its size, all in % of the panel. */
  left: string
  top: string
  width: string
  height: string
}

const rectBox = ([left, right, top, bottom]: [number, number, number, number]): Box => ({
  left: `${(left + right) / 2}%`,
  top: `${(top + bottom) / 2}%`,
  width: `${right - left}%`,
  height: `${bottom - top}%`,
})

/** Handed to .spot-hit, which decides how far beyond the picture it reaches. */
const hitBox = ({ left, top, width, height }: Box) =>
  ({ '--x': left, '--y': top, '--w': width, '--h': height }) as CSSProperties

function ScenePanel({
  themeId,
  background,
  backgroundDiffRect,
  items,
  counterparts,
  differenceIndexes,
  panel,
  foundIndexes,
  wrongTap,
  disabled,
  onTap,
}: {
  themeId: string
  /** bg.jpg, or bg__<id>.jpg for the bottom picture of a board with a background difference */
  background: string
  /** where the background differs, if it does — tappable in both pictures */
  backgroundDiffRect?: [number, number, number, number]
  items: (SpotDifferenceItem | null)[]
  /** The other picture's items — where this picture has nothing (a "missing" difference),
   * the empty spot is still tappable, at the other picture's object's position. */
  counterparts: (SpotDifferenceItem | null)[]
  differenceIndexes: number[]
  panel: 'left' | 'right'
  foundIndexes: Set<number>
  wrongTap: WrongTap | null
  disabled: boolean
  onTap: (index: number) => void
}) {
  const theme = SPOT_THEMES.find((t) => t.id === themeId)
  const bgFound = foundIndexes.has(BG_DIFF_INDEX)
  const hitClass = (isDifference: boolean, isFound: boolean) =>
    `spot-hit ${isDifference ? 'spot-hit--difference' : ''} ${isFound ? 'spot-hit--found' : ''}`.replace(/ +/g, ' ').trim()
  return (
    <div className="spot-scene-panel" style={{ backgroundImage: `url(${SPOT_IMAGE_BASE}/${themeId}/${background})` }}>
      {items.map((item, i) => {
        const shown = item ?? counterparts[i]
        if (!shown) return null
        const isWrong = wrongTap?.panel === panel && wrongTap.index === i
        return (
          <span
            key={i}
            className="spot-scene-item"
            style={{
              left: `${shown.xPct}%`,
              top: `${shown.yPct}%`,
              // Height is a % of the panel; width follows the sticker's own proportions.
              height: `${shown.size}%`,
              aspectRatio: String(spriteAspect(theme, shown.spriteId)),
            }}
          >
            {item && (
              // The shake lives on this inner element so its transform never wipes out the
              // outer one's centering transform.
              <span className={`spot-scene-item-inner ${isWrong ? 'wrong' : ''}`.trim()}>
                <img
                  src={`${SPOT_IMAGE_BASE}/${themeId}/${item.spriteId}${item.variant ? `__${item.variant}` : ''}.png`}
                  alt=""
                  draggable={false}
                  style={{ transform: item.flipped ? 'scaleX(-1)' : undefined }}
                />
              </span>
            )}
            {foundIndexes.has(i) && <span className="spot-found-ring" aria-hidden="true" />}
          </span>
        )
      })}
      {backgroundDiffRect && bgFound && (
        <span className="spot-scene-item" style={rectBox(backgroundDiffRect)}>
          <span className="spot-found-ring" aria-hidden="true" />
        </span>
      )}

      {backgroundDiffRect && (
        <button
          type="button"
          className={hitClass(true, bgFound)}
          style={hitBox(rectBox(backgroundDiffRect))}
          onClick={() => onTap(BG_DIFF_INDEX)}
          disabled={disabled}
          aria-label="background"
        />
      )}
      {items.map((item, i) => {
        const shown = item ?? counterparts[i]
        if (!shown) return null
        const width = (shown.size * spriteAspect(theme, shown.spriteId)) / PANEL_ASPECT_RATIO
        return (
          <button
            key={i}
            type="button"
            className={hitClass(differenceIndexes.includes(i), foundIndexes.has(i))}
            style={hitBox({ left: `${shown.xPct}%`, top: `${shown.yPct}%`, width: `${width}%`, height: `${shown.size}%` })}
            onClick={() => onTap(i)}
            disabled={disabled}
            aria-label={item ? item.spriteId : 'empty'}
          />
        )
      })}
    </div>
  )
}

export function SpotDifferenceBoard({
  question,
  onAllFound,
  onFailed,
  disabled,
}: SpotDifferenceBoardProps) {
  const { t } = useI18n()
  const [foundIndexes, setFoundIndexes] = useState<Set<number>>(new Set())
  const [wrongTap, setWrongTap] = useState<WrongTap | null>(null)
  const [wrongCount, setWrongCount] = useState(0)

  const total = question.differenceIndexes.length + (question.backgroundDiff ? 1 : 0)
  const found = foundIndexes.size

  function handleTap(panel: 'left' | 'right', index: number) {
    if (disabled) return
    const isDifference =
      index === BG_DIFF_INDEX ? !!question.backgroundDiff : question.differenceIndexes.includes(index)
    if (isDifference) {
      // Found is found: small fingers tap twice, and a mark that went away again would look
      // like a mistake.
      if (foundIndexes.has(index)) return
      playFoundSfx()
      const next = new Set(foundIndexes)
      next.add(index)
      setFoundIndexes(next)
      if (next.size === total) onAllFound()
    } else {
      setWrongTap({ panel, index })
      const nextWrongCount = wrongCount + 1
      setWrongCount(nextWrongCount)
      if (nextWrongCount >= MAX_WRONG_TAPS) onFailed()
      window.setTimeout(() => setWrongTap((cur) => (cur?.panel === panel && cur.index === index ? null : cur)), 350)
    }
  }

  return (
    <div className="spot-difference-board">
      {/* No instructional text/TTS here — the category header above this board already
          says "まちがいさがし" (spot the difference), and two side-by-side scenes with
          tappable items reads as "find what's different" on its own — unlike, say, とけい's
          setTime mode, whose prompt names a specific target time that isn't shown anywhere
          else, this board's old prompt was purely generic instruction, not per-question
          content. See the mobile-first-policy memory's 2026-09-29 note. */}
      <div className="spot-counts">
        <p className="spot-found-count">
          {t('spotDifferenceFoundCount', { found: String(found), total: String(total) })}
        </p>
        <p className="spot-wrong-count">
          {t('spotDifferenceWrongCount', { count: String(wrongCount), max: String(MAX_WRONG_TAPS) })}
        </p>
      </div>
      <div className="spot-panels">
        <ScenePanel
          themeId={question.theme}
          background="bg.jpg"
          backgroundDiffRect={question.backgroundDiff?.rect}
          items={question.leftItems}
          counterparts={question.rightItems}
          differenceIndexes={question.differenceIndexes}
          panel="left"
          foundIndexes={foundIndexes}
          wrongTap={wrongTap}
          disabled={disabled}
          onTap={(i) => handleTap('left', i)}
        />
        <ScenePanel
          themeId={question.theme}
          background={question.backgroundDiff ? `bg__${question.backgroundDiff.id}.jpg` : 'bg.jpg'}
          backgroundDiffRect={question.backgroundDiff?.rect}
          items={question.rightItems}
          counterparts={question.leftItems}
          differenceIndexes={question.differenceIndexes}
          panel="right"
          foundIndexes={foundIndexes}
          wrongTap={wrongTap}
          disabled={disabled}
          onTap={(i) => handleTap('right', i)}
        />
      </div>
    </div>
  )
}
