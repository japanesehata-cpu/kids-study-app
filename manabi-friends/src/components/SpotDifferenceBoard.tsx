import { useEffect, useState, type CSSProperties } from 'react'
import type { SpotDifferenceQuestion } from '../domain/types'
import { SPOT_PICTURES, type SpotChange } from '../domain/spotPictures'
import { useI18n } from '../i18n/I18nContext'
import { playFoundSfx } from '../lib/sfx'

/** Wrong taps allowed before the round ends in failure — a flat limit across every level,
 * matching the user's ask for a consistent "3 strikes" feel rather than a per-level value. */
const MAX_WRONG_TAPS = 3

/** The pictures are shown after this long even if one of them hasn't arrived. */
const MAX_WAIT_MS = 6000

type Panel = 'top' | 'bottom'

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
  panel: Panel
  id: string
}

const imageUrl = (scene: string, name: string) =>
  `${import.meta.env.BASE_URL}images/spot-pictures/${scene}/${name}.webp`

/** True once every picture has arrived. Without the wait, a repainted spot that loads a moment
 * after the scene would give itself away by popping in. */
function useLoaded(urls: string[]): boolean {
  const key = urls.join('|')
  const [loadedKey, setLoadedKey] = useState<string | null>(null)
  useEffect(() => {
    let current = true
    const done = () => {
      if (current) setLoadedKey(key)
    }
    const timer = window.setTimeout(done, MAX_WAIT_MS)
    const images = key.split('|').map(
      (url) =>
        new Promise<void>((resolve) => {
          const image = new Image()
          image.onload = image.onerror = () => resolve()
          image.src = url
        }),
    )
    void Promise.all(images).then(done)
    return () => {
      current = false
      window.clearTimeout(timer)
    }
  }, [key])
  return loadedKey === key
}

/** The middle of a box, and its size, all in % of the panel. */
function box([left, right, top, bottom]: SpotChange['area']) {
  return {
    left: `${(left + right) / 2}%`,
    top: `${(top + bottom) / 2}%`,
    width: `${right - left}%`,
    height: `${bottom - top}%`,
  }
}

/** Handed to .spot-hit, which decides how far beyond the spot it reaches. */
function hitBox(area: SpotChange['area']) {
  const { left, top, width, height } = box(area)
  return { '--x': left, '--y': top, '--w': width, '--h': height } as CSSProperties
}

function ScenePanel({
  scene,
  changes,
  repainted,
  differences,
  foundIds,
  wrongId,
  loaded,
  disabled,
  onTap,
}: {
  scene: string
  changes: SpotChange[]
  repainted: (id: string) => boolean
  differences: string[]
  foundIds: Set<string>
  wrongId: string | null
  loaded: boolean
  disabled: boolean
  onTap: (id: string) => void
}) {
  return (
    <div className="spot-scene-panel">
      <div className={`spot-scene ${loaded ? 'spot-scene--loaded' : ''} ${wrongId ? 'wrong' : ''}`.replace(/ +/g, ' ').trim()}>
        <img className="spot-scene-base" src={imageUrl(scene, 'base')} alt="" draggable={false} />
        {changes
          .filter((c) => repainted(c.id))
          .map((c) => (
            <img key={c.id} className="spot-scene-item" src={imageUrl(scene, c.id)} alt="" draggable={false} style={box(c.image)} />
          ))}
      </div>
      {changes
        .filter((c) => foundIds.has(c.id))
        .map((c) => (
          <span key={c.id} className="spot-scene-item" style={box(c.area)}>
            <span className="spot-found-ring" aria-hidden="true" />
          </span>
        ))}
      {changes.map((c) => {
        const names = ['spot-hit']
        if (differences.includes(c.id)) names.push('spot-hit--difference')
        if (foundIds.has(c.id)) names.push('spot-hit--found')
        return (
          <button
            key={c.id}
            type="button"
            className={names.join(' ')}
            style={hitBox(c.area)}
            onClick={() => onTap(c.id)}
            disabled={disabled}
            aria-label={c.id}
          />
        )
      })}
    </div>
  )
}

export function SpotDifferenceBoard({ question, onAllFound, onFailed, disabled }: SpotDifferenceBoardProps) {
  const { t } = useI18n()
  const [foundIds, setFoundIds] = useState<Set<string>>(new Set())
  const [wrongTap, setWrongTap] = useState<WrongTap | null>(null)
  const [wrongCount, setWrongCount] = useState(0)

  const { scene, differences } = question
  const changes = SPOT_PICTURES.find((p) => p.id === scene)?.changes ?? []
  const inTop = (id: string) => question.repainted.includes(id)
  const inBottom = (id: string) => inTop(id) !== differences.includes(id)
  const loaded = useLoaded(
    ['base', ...changes.map((c) => c.id).filter((id) => inTop(id) || inBottom(id))].map((name) => imageUrl(scene, name)),
  )

  function handleTap(panel: Panel, id: string) {
    if (disabled) return
    if (differences.includes(id)) {
      // Found is found: small fingers tap twice, and a mark that went away again would look
      // like a mistake.
      if (foundIds.has(id)) return
      playFoundSfx()
      const next = new Set(foundIds).add(id)
      setFoundIds(next)
      if (next.size === differences.length) onAllFound()
    } else {
      setWrongTap({ panel, id })
      const nextWrongCount = wrongCount + 1
      setWrongCount(nextWrongCount)
      if (nextWrongCount >= MAX_WRONG_TAPS) onFailed()
      window.setTimeout(() => setWrongTap((cur) => (cur?.panel === panel && cur.id === id ? null : cur)), 350)
    }
  }

  const renderPanel = (panel: Panel, repainted: (id: string) => boolean) => (
    <ScenePanel
      scene={scene}
      changes={changes}
      repainted={repainted}
      differences={differences}
      foundIds={foundIds}
      wrongId={wrongTap?.panel === panel ? wrongTap.id : null}
      loaded={loaded}
      disabled={disabled}
      onTap={(id) => handleTap(panel, id)}
    />
  )

  return (
    <div className="spot-difference-board">
      {/* No instructional text/TTS here — the category header above this board already
          says "まちがいさがし" (spot the difference), and two pictures of the same scene read
          as "find what's different" on their own. See the mobile-first-policy memory's
          2026-09-29 note. */}
      <div className="spot-counts">
        <p className="spot-found-count">
          {t('spotDifferenceFoundCount', { found: String(foundIds.size), total: String(differences.length) })}
        </p>
        <p className="spot-wrong-count">
          {t('spotDifferenceWrongCount', { count: String(wrongCount), max: String(MAX_WRONG_TAPS) })}
        </p>
      </div>
      <div className="spot-panels">
        {renderPanel('top', inTop)}
        {renderPanel('bottom', inBottom)}
      </div>
    </div>
  )
}
