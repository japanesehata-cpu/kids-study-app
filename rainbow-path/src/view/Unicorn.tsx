import { usePicture, type Mane, type Pose } from './pictures'

function PoseArt({ mane, pose, className = '' }: { mane: Mane; pose: Pose; className?: string }) {
  const { url, onError } = usePicture(`unicorn-${mane}-${pose}`)
  if (!url) return <span className={`unicorn-pose unicorn-emoji ${className}`}>🦄</span>
  return <img className={`unicorn-pose ${className}`} src={url} alt="" draggable={false} onError={onError} />
}

export function Unicorn({ mane, pose }: { mane: Mane; pose: 'run' | 'look' | 'joy' }) {
  return (
    <span className={`unicorn ${pose}`}>
      {pose === 'run' ? (
        <>
          <PoseArt mane={mane} pose="run1" className="stride-1" />
          <PoseArt mane={mane} pose="run2" className="stride-2" />
        </>
      ) : (
        <PoseArt mane={mane} pose={pose} />
      )}
    </span>
  )
}
