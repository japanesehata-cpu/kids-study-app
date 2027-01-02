import type { CSSProperties, ReactNode } from 'react'
import { isSpecial, type Animal, type Species } from '../rules/friends'
import type { ColorId, PatternId, Shelf } from '../rules/ingredients'
import type { Look } from '../rules/look'
import { DrawnFriend } from './DrawnFriend'
import { FITTINGS, type Fitting } from './fittings'
import { PAINTS } from './paints'
import { pictureUrl, usePicture } from './pictures'
import { RAINBOW } from './rainbow'
import { Bubble, Crown, Flower, Ribbon, Shoe, Star, Wing } from './shapes'
import { Twinkles } from './Twinkles'

export interface FriendArtProps {
  species: Species
  look: Look
  /** Makes these shine: the parts of a wish that were right. */
  glow?: ('animal' | Shelf)[]
}

const WHITE = { soft: '#fffdfa', strong: '#eee4ec' }
const paintOf = (color: ColorId | null) => (color ? PAINTS[color] : WHITE)

/** Larger the more of the ingredient went in. Only friends from before there were treats have
 * three of one. */
const GROWTH = [0, 1, 1.35, 1.6]

/** On the forehead and the body, clear of the face and of the ribbon. */
const markSpots = ({ eyes, ribbon }: Fitting) => [
  [76, eyes - 32], [124, eyes - 32], [79, ribbon + 27], [119, ribbon + 23], [91, ribbon + 51], [122, ribbon + 50],
]
const MARKS: Partial<Record<PatternId, ReactNode>> = { star: <Star />, flower: <Flower />, bubble: <Bubble /> }

/** docs/functional-design.md 3.3: colour, pattern and accessories are separate layers. */
export function FriendArt(props: FriendArtProps) {
  const { url, onError } = usePicture(`friend-${props.species}`)
  if (!url) return <DrawnFriend {...props} />
  const { species } = props
  const lines = <img src={url} alt="" draggable={false} onError={onError} />
  return (
    <span className="friend">
      <span className="friend-frame">
        {isSpecial(species) ? lines : <PaintedAnimal {...props} species={species} lines={lines} />}
        {(props.look.sparkle || isSpecial(species)) && <Layer><Twinkles /></Layer>}
      </span>
    </span>
  )
}

function PaintedAnimal({ species, look, glow = [], lines }: FriendArtProps & { species: Animal; lines: ReactNode }) {
  const { crown, eyes, ribbon, feet } = FITTINGS[species]
  const sizeOf = (id: string) => GROWTH[look.accessories.find((a) => a.id === id)?.amount ?? 0]
  const shine = (part: 'animal' | Shelf) => (glow.includes(part) ? 'soup-glow' : undefined)
  const marks = look.patterns.filter((p) => p.id !== 'rainbow')
  const stripe = 5 * GROWTH[look.patterns.find((p) => p.id === 'rainbow')?.amount ?? 0]
  const accessories = { crown: sizeOf('crown'), ribbon: sizeOf('ribbon'), wings: sizeOf('wings'), shoes: sizeOf('shoes') }
  return (
    <>
      {accessories.wings > 0 && (
        <Layer className={shine('accessory')}>
          <Piece name="wings" x={100} y={150} size={176 * accessories.wings ** 0.6}>
            <g transform="translate(100 156) scale(1.7)">
              <g transform="translate(8 0)"><Wing /></g>
              <g transform="translate(-8 0) scale(-1 1)"><Wing /></g>
            </g>
          </Piece>
        </Layer>
      )}
      <span className={`friend-layer ${shine('animal') ?? ''}`}>
        <Area species={species} cell={0} color={paintOf(look.limbs).strong} />
        <Area species={species} cell={1} color={paintOf(look.body)[look.deep ? 'strong' : 'soft']} />
        <Area species={species} cell={2} color={look.belly ? PAINTS[look.belly].strong : 'rgba(255, 250, 245, 0.6)'} />
        {stripe > 0 && (
          <span className="friend-layer" style={areaMask(species, 0)}>
            <Layer className={shine('pattern')}>
              <g strokeWidth={stripe} fill="none">
                {RAINBOW.map((color, i) => (
                  <g key={color} stroke={color}>
                    <path d={`M20 ${eyes - 40 + i * stripe}Q100 ${eyes - 64 + i * stripe} 180 ${eyes - 40 + i * stripe}`} />
                    <path d={`M50 ${ribbon + 32 + i * stripe}Q100 ${ribbon + 48 + i * stripe} 150 ${ribbon + 32 + i * stripe}`} />
                  </g>
                ))}
              </g>
            </Layer>
          </span>
        )}
        {lines}
        {/* Over the lines: an eyebrow across a star looks like a face of its own. */}
        {marks.length > 0 && (
          <span className="friend-layer" style={areaMask(species, 0)}>
            <Layer className={shine('pattern')}>
              {markSpots(FITTINGS[species]).map(([x, y], i) => {
                const { id, amount } = marks[i % marks.length]
                return (
                  <g key={i} transform={`rotate(${(i % 3) * 14 - 14} ${x} ${y})`}>
                    <Piece name={id} x={x} y={y} size={19 * GROWTH[amount]}>
                      <g transform={`translate(${x} ${y}) scale(${0.85 * GROWTH[amount]})`}>{MARKS[id]}</g>
                    </Piece>
                  </g>
                )
              })}
            </Layer>
          </span>
        )}
      </span>
      <Layer className={shine('accessory')}>
        {accessories.shoes > 0 &&
          feet.map((x, i) => (
            <g key={i} transform={`translate(${x} 216) scale(${(i ? -1 : 1) * accessories.shoes ** 0.6} ${accessories.shoes ** 0.6})`}>
              <Piece name="boot" x={-2} y={-15.5} size={37}>
                <g transform="translate(0 -14)"><Shoe /></g>
              </Piece>
            </g>
          ))}
        {accessories.ribbon > 0 && (
          <Piece name="ribbon" x={100} y={ribbon + 7 * accessories.ribbon} size={46 * accessories.ribbon}>
            <g transform={`translate(100 ${ribbon}) scale(${accessories.ribbon})`}><Ribbon /></g>
          </Piece>
        )}
        {accessories.crown > 0 && (
          <Piece name="crown" x={100} y={crown - 18 * accessories.crown} size={56 * accessories.crown}>
            <g transform={`translate(100 ${crown - 14 * accessories.crown}) scale(${accessories.crown})`}><Crown /></g>
          </Piece>
        )}
      </Layer>
    </>
  )
}

/** The whole animal, its body and its belly lie side by side in one picture, as masks. */
function areaMask(species: Animal, cell: 0 | 1 | 2): CSSProperties {
  const image = `url(${pictureUrl(`friend-${species}-areas`)})`
  const place = { size: '300% 100%', position: `${cell * 50}% 0` }
  return {
    WebkitMaskImage: image, maskImage: image,
    WebkitMaskSize: place.size, maskSize: place.size,
    WebkitMaskPosition: place.position, maskPosition: place.position,
  }
}

function Area({ species, cell, color }: { species: Animal; cell: 0 | 1 | 2; color: string }) {
  return <span className="friend-layer" style={{ ...areaMask(species, cell), backgroundColor: color }} />
}

/** Drawn in units: 200 across, 0 at the top of the head, 213 at the soles. */
function Layer({ className = '', children }: { className?: string; children: ReactNode }) {
  return (
    <svg className={`friend-layer ${className}`} viewBox="0 -30 200 250" aria-hidden="true" overflow="visible">
      {children}
    </svg>
  )
}

/** A square picture around x, y; the children stand in when it cannot be loaded. */
function Piece({ name, x, y, size, children }: { name: string; x: number; y: number; size: number; children: ReactNode }) {
  const { url, onError } = usePicture(name)
  if (!url) return children
  return <image href={url} x={x - size / 2} y={y - size / 2} width={size} height={size} onError={onError} />
}
