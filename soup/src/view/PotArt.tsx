import { shelfOf, type Ingredient } from '../rules/ingredients'
import { lookOf } from '../rules/look'
import { IngredientArt } from './IngredientArt'
import { PAINTS } from './paints'

const PLAIN = '#fff4dc'
// Beside the floating ingredients, which would hide them.
const GLINTS = [
  { x: 46, y: 64, color: '#ffc93c' },
  { x: 194, y: 64, color: '#ff8fb8' },
  { x: 120, y: 46, color: '#7cc8f5' },
]
const FLOATING = [
  { left: '20%', top: '14%' },
  { left: '56%', top: '12%' },
  { left: '38%', top: '21%' },
]

export function PotArt({ pot, stirred }: { pot: Ingredient[]; stirred: number }) {
  // The soup already has the colours of the friend it will become, or nobody could guess.
  const { body, limbs, belly, deep } = lookOf(pot)
  const base = body ? PAINTS[body][deep ? 'strong' : 'soft'] : PLAIN
  const glints = GLINTS.slice(0, pot.filter((i) => shelfOf(i) !== 'color').length)
  return (
    <span className="soup-pot-art">
      <svg viewBox="0 0 240 200" aria-hidden="true" overflow="visible">
        <g fill="none" stroke="#7fb4d8" strokeWidth={13} strokeLinecap="round">
          <path d="M22 88Q-4 92 4 118 10 130 28 124M218 88Q244 92 236 118 230 130 212 124" />
        </g>
        <path d="M18 66Q14 190 120 192 226 190 222 66z" fill="#a9dcf6" stroke="#6aa9d3" strokeWidth={4} />
        <path d="M36 112Q42 162 84 176" stroke="#fff" strokeWidth={9} strokeLinecap="round" fill="none" opacity={0.75} />
        <path d="M120 152q-14-20-22-6 0 12 22 25 22-13 22-25-8-14-22 6z" fill="#ff9dc0" stroke="#e0669a" strokeWidth={2.5} />
        <ellipse cx={120} cy={62} rx={108} ry={36} fill="#d6f0fd" stroke="#6aa9d3" strokeWidth={4} />
        <ellipse className="soup-liquid" cx={120} cy={66} rx={92} ry={27} fill={base} />
        <g fill="none" strokeWidth={9} strokeLinecap="round">
          {limbs && limbs !== body && <path d="M50 70Q74 48 106 58T170 58Q196 60 188 74" stroke={PAINTS[limbs].strong} />}
          {belly && <path d="M66 80Q100 92 136 80T180 80" stroke={PAINTS[belly].strong} />}
        </g>
        <ellipse cx={120} cy={66} rx={92} ry={27} fill="#fffbd0" opacity={stirred * 0.85} />
        {glints.map(({ x, y, color }, i) => (
          <path key={i} className="soup-twinkle" style={{ animationDelay: `${i * 0.3}s` }} d={`M${x} ${y - 13}l3.5 9.5 9.5 3.5-9.5 3.5-3.5 9.5-3.5-9.5-9.5-3.5 9.5-3.5z`} fill="#fff" stroke={color} strokeWidth={2.5} />
        ))}
        <g fill="#fff" opacity={0.7}>
          <circle className="soup-boil" cx={66} cy={66} r={7} />
          <circle className="soup-boil late" cx={170} cy={62} r={9} />
          <circle className="soup-boil later" cx={128} cy={80} r={5} />
        </g>
      </svg>
      {pot.map((id, i) => (
        <span key={i} className="soup-floating" style={{ ...FLOATING[i], opacity: 1 - stirred * 0.8 }}>
          <IngredientArt id={id} />
        </span>
      ))}
    </span>
  )
}
