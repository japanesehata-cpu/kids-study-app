import { PictureArt } from './PictureArt'

export const IconStar = ({ className }: { className?: string }) => <PictureArt name="star" emoji="⭐" className={className} />

/** A star that is worth `count`: as a number, and as dots to count. */
export function StarArt({ count }: { count: number }) {
  return (
    <span className="star-art">
      <IconStar />
      <span className="star-number">{count}</span>
      <span className="star-dots" aria-hidden="true">{Array.from({ length: count }, (_, i) => <i key={i} />)}</span>
    </span>
  )
}

/** As many hollows as the castle wants; stars drop in while the unicorn runs. */
export function StarRack({ target, sum, judged }: { target: number; sum: number; judged: boolean }) {
  const over = Math.max(0, sum - target)
  return (
    <div className={`star-rack${judged && sum < target ? ' short' : ''}`} data-rows={Math.ceil(target / 5)}>
      <span className="rack-board" aria-hidden="true" />
      {Array.from({ length: target }, (_, i) => (
        <span key={i} className={`hollow${i < sum ? ' full' : ''}`}>
          <IconStar className="empty" />
          {i < sum && <IconStar />}
        </span>
      ))}
      {/* More than fit: they fly back up into the sky. */}
      {Array.from({ length: over }, (_, i) => (
        <span key={`over-${i}`} className={`over${judged ? ' away' : ''}`} style={{ left: `${88 - i * 9}%`, animationDelay: `${i * 0.08}s` }}>
          <IconStar />
        </span>
      ))}
    </div>
  )
}
