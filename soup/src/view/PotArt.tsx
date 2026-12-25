import type { ColorId, Ingredient } from '../rules/ingredients'
import { IngredientArt } from './IngredientArt'

const SOUP: Record<ColorId, string> = { strawberry: '#ff9fc0', drop: '#8fd3f8', lemon: '#ffe36b', grape: '#c0a0f3' }
const PLAIN = ['#fff4dc', '#ffeec4', '#ffe9d6', '#fbe4ee']
const FLOATING = [
  { left: '20%', top: '14%' },
  { left: '56%', top: '12%' },
  { left: '38%', top: '21%' },
]

/** The soup takes on the last colour added, so every ingredient shows an effect at once. */
function soupColor(pot: Ingredient[]): string {
  const color = pot.findLast((i): i is ColorId => i in SOUP)
  return color ? SOUP[color] : PLAIN[pot.length]
}

export function PotArt({ pot, stirred }: { pot: Ingredient[]; stirred: number }) {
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
        <ellipse className="soup-liquid" cx={120} cy={66} rx={92} ry={27} fill={soupColor(pot)} />
        <ellipse cx={120} cy={66} rx={92} ry={27} fill="#fffbd0" opacity={stirred * 0.85} />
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
