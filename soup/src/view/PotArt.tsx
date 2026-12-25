import { isFinery, shelfOf, type Ingredient } from '../rules/ingredients'
import { lookOf } from '../rules/look'
import { IconArt } from './IconArt'
import { IngredientArt } from './IngredientArt'
import { PAINTS } from './paints'
import { usePicture } from './pictures'

const PLAIN = '#fff4dc'
// Beside what floats, which would hide them.
const GLINTS = [
  { left: '10%', top: '20%' },
  { left: '78%', top: '20%' },
  { left: '44%', top: '4%' },
]
// On the left: the animal looks out on the right.
const FLOATING = [
  { left: '14%', top: '6%' },
  { left: '27%', top: '14%' },
]

/** Two turns outwards on the surface of the soup, which is seen from slightly above. */
const swirl = (from: number) =>
  'M' +
  Array.from({ length: 41 }, (_, i) => {
    const angle = from + (i / 40) * Math.PI * 4
    const r = 0.1 + (i / 40) * 0.85
    return `${(120 + Math.cos(angle) * r * 78).toFixed(1)} ${(65 + Math.sin(angle) * r * 23).toFixed(1)}`
  }).join('L')
const SWIRLS = [swirl(0), swirl(Math.PI)]

export function PotArt({ pot, stirred }: { pot: Ingredient[]; stirred: number }) {
  const { url, onError } = usePicture('pot')
  // The soup already has the colours of the friend it will become, or nobody could guess.
  const { body, limbs, belly, deep } = lookOf(pot)
  const base = body ? PAINTS[body][deep ? 'strong' : 'soft'] : PLAIN
  const finery = pot.filter(isFinery)
  const glints = GLINTS.slice(0, finery.filter((i) => shelfOf(i) !== 'color').length)
  return (
    <span className="soup-pot-art">
      <svg viewBox="0 0 240 200" aria-hidden="true" overflow="visible">
        {/* The soup lies under the pot, whose picture has a hole where the soup shows. */}
        <ellipse className="soup-liquid" cx={120} cy={62} rx={88} ry={31} fill={base} />
        <ellipse cx={120} cy={62} rx={88} ry={31} fill="#7a4a5c" opacity={0.14} />
        <ellipse className="soup-liquid" cx={127} cy={72} rx={84} ry={31} fill={base} />
        <g fill="none" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round">
          {limbs && limbs !== body && <path d={SWIRLS[0]} stroke={PAINTS[limbs].strong} />}
          {belly && <path d={SWIRLS[1]} stroke={PAINTS[belly].strong} />}
        </g>
        <ellipse cx={120} cy={62} rx={88} ry={31} fill="#fffbd0" opacity={stirred * 0.85} />
        <path d="M66 57Q80 48 102 46" stroke="#fff" strokeWidth={4} strokeLinecap="round" fill="none" opacity={0.75} />
        <g fill="#fff" fillOpacity={0.45} stroke="#fff" strokeWidth={1.5}>
          <circle className="soup-boil" cx={66} cy={66} r={6} />
          <circle className="soup-boil late" cx={174} cy={62} r={8} />
          <circle className="soup-boil later" cx={132} cy={78} r={5} />
        </g>
        {url ? <image href={url} x={0} y={13.6} width={240} height={186.4} onError={onError} /> : <DrawnPot />}
      </svg>
      {/* The treat does not float: the animal has eaten it. */}
      {finery.map((id, i) => (
        <span key={i} className="soup-floating" style={{ ...FLOATING[i], opacity: 1 - stirred * 0.8 }}>
          <span className="soup-dipped">
            <IngredientArt id={id} />
          </span>
        </span>
      ))}
      {glints.map((place, i) => (
        <span key={i} className="soup-glint" style={{ ...place, animationDelay: `${i * 0.3}s` }}>
          <IconArt icon="sparkle" />
        </span>
      ))}
    </span>
  )
}

function DrawnPot() {
  return (
    <g>
      <g fill="none" stroke="#7fb4d8" strokeWidth={13} strokeLinecap="round">
        <path d="M22 88Q-4 92 4 118 10 130 28 124M218 88Q244 92 236 118 230 130 212 124" />
      </g>
      <path d="M18 66Q14 190 120 192 226 190 222 66A102 34 0 0 1 18 66z" fill="#a9dcf6" stroke="#6aa9d3" strokeWidth={4} />
      <path d="M36 112Q42 162 84 176" stroke="#fff" strokeWidth={9} strokeLinecap="round" fill="none" opacity={0.75} />
      <path d="M120 152q-14-20-22-6 0 12 22 25 22-13 22-25-8-14-22 6z" fill="#ff9dc0" stroke="#e0669a" strokeWidth={2.5} />
      <path d="M12 62a108 36 0 0 1 216 0 108 36 0 0 1-216 0zM36 62a84 26 0 0 0 168 0 84 26 0 0 0-168 0z" fill="#d6f0fd" fillRule="evenodd" stroke="#6aa9d3" strokeWidth={4} />
    </g>
  )
}
