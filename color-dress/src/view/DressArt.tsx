import type { CSSProperties } from 'react'
import { COLORS, type Color } from '../rules/colors'
import type { Part } from '../rules/orders'
import type { Wearer } from '../rules/people'
import type { DressColors } from '../state/save'
import { PictureArt } from './PictureArt'
import { usePicture } from './pictures'

interface Props {
  wearer: Wearer
  colors: DressColors
  /** To be dyed: a soft light goes around them. */
  asked?: readonly Part[]
  chosen?: Part | null
  /** These sway. */
  wrong?: readonly Part[]
}

/** The ribbon is in front of the others. */
const LAYERS: readonly Part[] = ['skirt', 'sleeves', 'ribbon']

/** Somebody in a dress of these colors. What has no color stays white. */
export function DressArt({ wearer, colors, asked = [], chosen = null, wrong = [] }: Props) {
  return (
    <span className="dress">
      <PictureArt name={`wearer-${wearer}`} emoji="👸" />
      {LAYERS.map((part) => (
        <PartArt key={part} wearer={wearer} part={part} color={colors[part] ?? null} light={chosen === part ? 'chosen' : asked.includes(part) ? 'asked' : ''} wrong={wrong.includes(part)} />
      ))}
    </span>
  )
}

function PartArt({ wearer, part, color, light, wrong }: { wearer: Wearer; part: Part; color: Color | null; light: string; wrong: boolean }) {
  const { url, onError } = usePicture(`area-${wearer}-${part}`)
  const hex = color && COLORS[color].hex
  if (!url) return <span className={`blot ${part} ${light}${wrong ? ' wrong' : ''}`} style={{ background: hex ?? '#fff' }} />
  return (
    <>
      <img className={`light ${light}`} src={url} alt="" draggable={false} onError={onError} />
      <span className={`part ${part}${wrong ? ' wrong' : ''}`} data-color={color ?? undefined} style={{ '--shape': `url(${url})`, backgroundColor: hex ?? '#fff' } as CSSProperties} />
    </>
  )
}
