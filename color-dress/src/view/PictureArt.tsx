import { usePicture } from './pictures'

/** One picture filling its frame, or the emoji in its place. */
export function PictureArt({ name, emoji, className = '' }: { name: string; emoji: string; className?: string }) {
  const { url, onError } = usePicture(name)
  if (!url) {
    return (
      <svg className={`picture ${className}`} viewBox="0 0 100 100" aria-hidden="true">
        <text x={50} y={54} fontSize={76} textAnchor="middle" dominantBaseline="middle">{emoji}</text>
      </svg>
    )
  }
  return <img className={`picture ${className}`} src={url} alt="" draggable={false} onError={onError} />
}
