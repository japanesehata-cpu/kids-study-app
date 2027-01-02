import { RESIDENTS } from '../rules/residents'
import { Picture } from './Picture'
import { RESIDENT_EMOJI } from './residents'

/** One of those who move into the garden, by the order they come. `shadow` shows only who it
 * might be. */
export function ResidentArt({ index, shadow = false }: { index: number; shadow?: boolean }) {
  const id = RESIDENTS[index]
  return (
    <svg className={`resident-art${shadow ? ' shadow' : ''}`} viewBox="0 0 100 100" aria-hidden="true">
      <Picture name={id} width={100} height={100} preserveAspectRatio="xMidYMax meet">
        <text x={50} y={78} fontSize={76} textAnchor="middle">
          {RESIDENT_EMOJI[id]}
        </text>
      </Picture>
    </svg>
  )
}
