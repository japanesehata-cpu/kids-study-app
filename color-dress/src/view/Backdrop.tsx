import { usePicture } from './pictures'

export function Backdrop({ name }: { name: 'workshop' | 'hall' }) {
  const { url, onError } = usePicture(name)
  return <div className={`backdrop ${name}`}>{url && <img src={url} alt="" draggable={false} onError={onError} />}</div>
}
