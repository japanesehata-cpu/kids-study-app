import type { PieceShape } from './geometry'
import { usePicture } from './pictures'

const PATHS: Record<PieceShape, string> = { straight: 'M50 0V100', curve: 'M50 0A50 50 0 0 0 100 50', end: 'M50 0V50' }

/** A piece of rainbow filling its cell, turned clockwise by quarters. */
export function PieceArt({ shape, turn }: { shape: PieceShape; turn: number }) {
  const { url, onError } = usePicture(`piece-${shape}`)
  const style = { transform: `rotate(${turn * 90}deg)` }
  if (!url) {
    return (
      <svg className="piece-art" style={style} viewBox="0 0 100 100" aria-hidden="true">
        <path d={PATHS[shape]} fill="none" stroke="#7b5444" strokeWidth={56} />
        <path d={PATHS[shape]} fill="none" stroke="#ffd0de" strokeWidth={48} />
      </svg>
    )
  }
  return <img className="piece-art" style={style} src={url} alt="" draggable={false} onError={onError} />
}
