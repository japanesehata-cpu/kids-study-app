import { Picture } from './Picture'
import { VISITORS } from './visitors'

/** One of the garden's animal friends, by the order they come. */
export function VisitorArt({ index }: { index: number }) {
  const { picture, emoji } = VISITORS[index]
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <Picture name={picture} width={100} height={100}>
        <text x={50} y={78} fontSize={76} textAnchor="middle">
          {emoji}
        </text>
      </Picture>
    </svg>
  )
}
