import { usePicture, type Icon } from './pictures'

/* Shown when a picture cannot be loaded (docs/architecture.md 8). */
const EMOJI: Record<Icon, string> = {
  home: '🏠',
  castle: '🏰',
  note: '🎵',
  'note-off': '🔇',
  arrow: '▶',
  heart: '💗',
  sparkle: '✨',
  hand: '👆',
}

/** As large as the text around it. `back` turns the arrow to the left. */
export function IconArt({ icon, back = false }: { icon: Icon; back?: boolean }) {
  const { url, onError } = usePicture(`icon-${icon}`)
  const className = `icon-art${back ? ' back' : ''}`
  if (!url) return <span className={className}>{EMOJI[icon]}</span>
  return <img className={className} src={url} alt="" draggable={false} onError={onError} />
}
