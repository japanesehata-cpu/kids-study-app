import { DOWN, LEFT, RIGHT, UP, type Card, type Side } from '../rules/walk'

const COLORS: Record<Side, { face: string; arrow: string }> = {
  [UP]: { face: '#d6effc', arrow: '#6dbdea' },
  [RIGHT]: { face: '#ffe0ea', arrow: '#f487ac' },
  [DOWN]: { face: '#dcf3d8', arrow: '#79c48a' },
  [LEFT]: { face: '#fff0c4', arrow: '#f2b445' },
}
const LINE = '#6b4434'
/** To the right; the others are turned. */
const ARROW = 'M10 36 Q10 30 16 30 H50 V17 Q50 9 57 14 L90 44 Q95 50 90 56 L57 86 Q50 91 50 83 V70 H16 Q10 70 10 64 Z'

/** Which way, and how many cells. A jump shows what it goes over instead of a number. */
export function CardArt({ card }: { card: Card }) {
  const { face, arrow } = COLORS[card.side]
  return (
    <svg className="card-art" viewBox="0 0 100 100" aria-hidden="true">
      <rect x="2.5" y="2.5" width="95" height="95" rx="20" fill={face} stroke={LINE} strokeWidth="4" />
      <rect x="9" y="8" width="82" height="9" rx="4.5" fill="#fff" opacity="0.65" />
      {card.jump ? (
        <Leap side={card.side} color={arrow} />
      ) : (
        <path d={ARROW} fill={arrow} stroke={LINE} strokeWidth="4" strokeLinejoin="round" transform={`rotate(${(card.side - RIGHT) * 90} 50 50) translate(4 4) scale(0.92)`} />
      )}
      {!card.jump && (
        <text x={50 + NUDGE[card.side][0]} y={51 + NUDGE[card.side][1]} fontSize="50" textAnchor="middle" dominantBaseline="central" className="card-number">
          {card.steps}
        </text>
      )}
    </svg>
  )
}

/** Towards the wide head of the arrow. */
const NUDGE: Record<Side, [number, number]> = { [UP]: [0, -2], [RIGHT]: [3, 0], [DOWN]: [0, 3], [LEFT]: [-3, 0] }

/** Over a pond: in an arc to the sides, straight across it up and down. An arc turned on its side
 * would look like an arrow that goes round. */
function Leap({ side, color }: { side: Side; color: string }) {
  const pond = { fill: '#a9dcf3', stroke: LINE, strokeWidth: 3.5 }
  if (side === UP || side === DOWN) {
    return (
      <>
        <ellipse cx="50" cy={side === UP ? 66 : 34} rx="37" ry="13" {...pond} />
        <path d="M41 90 V46 H24 L50 13 L76 46 H59 V90 Z" fill={color} stroke={LINE} strokeWidth="4" strokeLinejoin="round" transform={side === DOWN ? 'rotate(180 50 50)' : undefined} />
      </>
    )
  }
  return (
    <g transform={side === LEFT ? 'translate(100 0) scale(-1 1)' : undefined}>
      <ellipse cx="46" cy="75" rx="17" ry="9" {...pond} />
      <path d="M17 70 C17 22 72 14 75 54" fill="none" stroke={LINE} strokeWidth="18" strokeLinecap="round" />
      <path d="M54 50 L96 50 L76 80 Z" fill={color} stroke={LINE} strokeWidth="4" strokeLinejoin="round" />
      <path d="M17 70 C17 22 72 14 75 54" fill="none" stroke={color} strokeWidth="10.5" strokeLinecap="round" />
    </g>
  )
}
