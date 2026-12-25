import { useId, type ReactNode } from 'react'
import type { ColorId, PatternId, Shelf } from '../rules/ingredients'
import type { Look } from '../rules/look'
import type { Species } from '../rules/friends'
import { RAINBOW } from './rainbow'
import { Bubble, Crown, Flower, Ribbon, Shoe, Star, Wing } from './shapes'

interface Paint {
  soft: string
  strong: string
  edge: string
}

const WHITE: Paint = { soft: '#fffdfa', strong: '#fffdfa', edge: '#cbb3bf' }
const PAINTS: Record<ColorId, Paint> = {
  strawberry: { soft: '#ffc6da', strong: '#ff86b0', edge: '#d95f92' },
  drop: { soft: '#c3e8fc', strong: '#6fc3f3', edge: '#4299cf' },
  lemon: { soft: '#fff2a8', strong: '#ffd83d', edge: '#cf9f22' },
  grape: { soft: '#dfcdfb', strong: '#ae85ee', edge: '#8460c7' },
}
const paintOf = (color: ColorId | null) => (color ? PAINTS[color] : WHITE)

/** Larger the more of the ingredient went in. */
const GROWTH = [0, 1, 1.4, 1.75]

const INK = '#5b3b52'

// Clear of the face, the belly ribbon and each other even when drawn large.
const MARK_SPOTS = [
  [70, 50], [130, 50], [76, 152], [124, 152], [100, 168], [60, 74], [140, 74], [83, 183], [117, 183],
]

const MARKS: Partial<Record<PatternId, ReactNode>> = { star: <Star />, flower: <Flower />, bubble: <Bubble /> }

function Behind({ species, limb, edge }: { species: Species; limb: string; edge: string }) {
  const style = { fill: limb, stroke: edge, strokeWidth: 3 }
  switch (species) {
    case 'rabbit':
      return (
        <g {...style}>
          <circle cx={143} cy={180} r={12} />
          <ellipse cx={74} cy={26} rx={14} ry={35} transform="rotate(-8 74 26)" />
          <ellipse cx={126} cy={26} rx={14} ry={35} transform="rotate(8 126 26)" />
          <g fill="#ffb3c9" stroke="none">
            <ellipse cx={74} cy={26} rx={6} ry={24} transform="rotate(-8 74 26)" />
            <ellipse cx={126} cy={26} rx={6} ry={24} transform="rotate(8 126 26)" />
          </g>
        </g>
      )
    case 'kitten':
      return (
        <g {...style} strokeLinejoin="round">
          <path d="M132 188Q172 186 164 152 161 140 154 146 156 172 130 172z" />
          <path d="M52 62 54 12Q80 20 92 38zM148 62 146 12Q120 20 108 38z" />
          <path d="M60 46 62 26Q74 30 80 38zM140 46 138 26Q126 30 120 38z" fill="#ffb3c9" stroke="none" />
        </g>
      )
    case 'bear':
      return (
        <g {...style}>
          <circle cx={60} cy={42} r={20} />
          <circle cx={140} cy={42} r={20} />
          <g fill="#ffd9c2" stroke="none">
            <circle cx={60} cy={42} r={10} />
            <circle cx={140} cy={42} r={10} />
          </g>
        </g>
      )
    case 'squirrel':
      return (
        <g {...style} strokeLinejoin="round">
          <path d="M128 200Q196 204 190 138 186 98 158 104 142 110 152 128 166 142 146 160 128 172 128 200z" />
          <path d="M60 54Q50 18 64 14 82 22 88 40zM140 54Q150 18 136 14 118 22 112 40z" />
        </g>
      )
    case 'chick':
      return <path d="M92 34Q82 12 94 14 98 4 104 14 118 10 108 34z" {...style} strokeLinejoin="round" />
    case 'unicorn':
      return (
        <g {...style} strokeLinejoin="round">
          <path d="M136 186Q174 190 170 214 150 216 132 200z" fill="#ffc4dc" />
          <path d="M56 56Q44 28 58 20 76 28 82 44zM144 56Q156 28 142 20 124 28 118 44z" />
        </g>
      )
  }
}

function Face({ species }: { species: Species }) {
  return (
    <g>
      {species === 'unicorn' && (
        <g strokeLinejoin="round">
          <path d="M108 32Q150 28 154 82 156 110 148 126 138 100 138 82 132 54 108 32z" fill="#ffc4dc" stroke="#e58bb0" strokeWidth={2.5} />
          <path d="M90 50 100 6 110 50Q100 55 90 50z" fill="#ffe08a" stroke="#d9a531" strokeWidth={2.5} />
          <path d="M94 36 107 31M96 24 104 20" stroke="#d9a531" strokeWidth={2} />
        </g>
      )}
      {(species === 'bear' || species === 'squirrel') && <ellipse cx={100} cy={104} rx={20} ry={15} fill="#fffaf2" opacity={0.9} />}
      <g fill={INK}>
        <ellipse cx={78} cy={88} rx={6} ry={8} />
        <ellipse cx={122} cy={88} rx={6} ry={8} />
      </g>
      <g fill="#fff">
        <circle cx={80} cy={85} r={2.5} />
        <circle cx={124} cy={85} r={2.5} />
      </g>
      <g fill="#ff7f9f" opacity={0.5}>
        <circle cx={65} cy={103} r={7.5} />
        <circle cx={135} cy={103} r={7.5} />
      </g>
      {species === 'chick' ? (
        <path d="M88 98Q100 90 112 98 106 112 100 112 94 112 88 98z" fill="#ffa94d" stroke="#d97f1f" strokeWidth={2} strokeLinejoin="round" />
      ) : (
        <g>
          <ellipse cx={100} cy={98} rx={5} ry={3.6} fill={species === 'bear' ? INK : '#f0688f'} />
          <path d="M91 104Q95.5 110 100 104 104.5 110 109 104" stroke={INK} strokeWidth={2.5} fill="none" strokeLinecap="round" />
        </g>
      )}
      {species === 'squirrel' && <path d="M96 109h8v7h-8z" fill="#fff" stroke={INK} strokeWidth={1.5} strokeLinejoin="round" />}
      {species === 'kitten' && <path d="M50 96 36 92M50 104 36 106M150 96 164 92M150 104 164 106" stroke={INK} strokeWidth={2} strokeLinecap="round" />}
    </g>
  )
}

interface Props {
  species: Species
  look: Look
  /** Makes these features shine: the parts of a wish that were right. */
  glow?: Shelf[]
}

/** docs/functional-design.md 3.14: colour, pattern and accessories are separate layers. */
export function FriendArt({ species, look, glow = [] }: Props) {
  const clip = useId()
  const body = paintOf(look.body)
  const limbs = paintOf(look.limbs)
  // A second colour is always drawn strong, or the ears of two pale colours look alike.
  const limb = look.deep || look.limbs !== look.body ? limbs.strong : limbs.soft
  const accessory = (id: string) => GROWTH[look.accessories.find((a) => a.id === id)?.amount ?? 0]
  const shine = (shelf: Shelf) => (glow.includes(shelf) ? 'soup-glow' : undefined)
  const marks = look.patterns.filter((p) => p.id !== 'rainbow')
  const rainbow = GROWTH[look.patterns.find((p) => p.id === 'rainbow')?.amount ?? 0]
  const fill = look.deep ? body.strong : body.soft

  return (
    <svg viewBox="0 0 200 220" aria-hidden="true" overflow="visible">
      <defs>
        <clipPath id={clip}>
          <path d="M46 84Q46 32 100 32 154 32 154 84 154 95 149 104L51 104Q46 95 46 84z" />
          <ellipse cx={100} cy={162} rx={42} ry={38} />
        </clipPath>
      </defs>
      {accessory('wings') > 0 && (
        <g className={shine('accessory')}>
          <g transform={`translate(128 148) scale(${accessory('wings')})`}><Wing /></g>
          <g transform={`translate(72 148) scale(${-accessory('wings')} ${accessory('wings')})`}><Wing /></g>
        </g>
      )}
      <g className={shine('color')}>
        <Behind species={species} limb={limb} edge={limbs.edge} />
        <g fill={limb} stroke={limbs.edge} strokeWidth={3}>
          <ellipse cx={80} cy={201} rx={17} ry={11} />
          <ellipse cx={120} cy={201} rx={17} ry={11} />
        </g>
        <ellipse cx={100} cy={162} rx={42} ry={38} fill={fill} stroke={body.edge} strokeWidth={3} />
        <ellipse cx={100} cy={168} rx={25} ry={25} fill={look.belly ? PAINTS[look.belly].strong : '#fff'} opacity={look.belly ? 1 : 0.45} />
        <ellipse cx={100} cy={84} rx={54} ry={51} fill={fill} stroke={body.edge} strokeWidth={3} />
      </g>
      <g className={shine('pattern')}>
        {rainbow > 0 && (
          <g clipPath={`url(#${clip})`} strokeWidth={5 * rainbow} fill="none">
            {RAINBOW.map((color, i) => (
              <g key={color} stroke={color}>
                <path d={`M40 ${(36 + i * 5 * rainbow).toFixed(1)}Q100 ${(20 + i * 5 * rainbow).toFixed(1)} 160 ${(36 + i * 5 * rainbow).toFixed(1)}`} />
                <path d={`M50 ${(148 + i * 5 * rainbow).toFixed(1)}Q100 ${(166 + i * 5 * rainbow).toFixed(1)} 150 ${(148 + i * 5 * rainbow).toFixed(1)}`} />
              </g>
            ))}
          </g>
        )}
        {marks.length > 0 &&
          MARK_SPOTS.map(([x, y], i) => {
            const { id, amount } = marks[i % marks.length]
            return (
              <g key={i} transform={`translate(${x} ${y}) rotate(${(i % 3) * 14 - 14}) scale(${(0.85 * GROWTH[amount]).toFixed(2)})`}>
                {MARKS[id]}
              </g>
            )
          })}
      </g>
      <g fill={limb} stroke={limbs.edge} strokeWidth={3} className={shine('color')}>
        <ellipse cx={56} cy={152} rx={11} ry={19} transform="rotate(28 56 152)" />
        <ellipse cx={144} cy={152} rx={11} ry={19} transform="rotate(-28 144 152)" />
      </g>
      <Face species={species} />
      <g className={shine('accessory')}>
        {accessory('shoes') > 0 && (
          <>
            <g transform={`translate(79 199) scale(${accessory('shoes')})`}><Shoe /></g>
            <g transform={`translate(121 199) scale(${accessory('shoes')})`}><Shoe /></g>
          </>
        )}
        {accessory('ribbon') > 0 && <g transform={`translate(100 136) scale(${accessory('ribbon')})`}><Ribbon /></g>}
        {accessory('crown') > 0 && <g transform={`translate(100 ${34 - 12 * (accessory('crown') - 1)}) scale(${accessory('crown')})`}><Crown /></g>}
      </g>
      {look.sparkle &&
        [[28, 40], [172, 52], [22, 128], [180, 120], [40, 196], [164, 196]].map(([x, y], i) => (
          <path key={i} className="soup-twinkle" style={{ animationDelay: `${i * 0.23}s` }} d={`M${x} ${y - 13}l3.5 9.5 9.5 3.5-9.5 3.5-3.5 9.5-3.5-9.5-9.5-3.5 9.5-3.5z`} fill="#fff6c2" stroke="#ffc93c" strokeWidth={2} />
        ))}
    </svg>
  )
}
