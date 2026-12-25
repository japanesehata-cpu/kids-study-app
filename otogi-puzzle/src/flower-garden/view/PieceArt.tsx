import type { Piece } from '../rules/types'
import { Petals } from './FlowerArt'
import { Picture } from './Picture'
import { S } from './strings'

/* The petals, numbers and marks are always drawn here, never part of a picture: they are
 * what the child counts. The small drawn faces and animals are the fallback for a picture
 * that cannot be loaded (docs/architecture.md 4). */

const TIERS = {
  bud: { body: '#cdeefb', edge: '#7cc8f5', face: '#fffbe6' },
  flower: { body: '#ffd9e8', edge: '#ff9cc2', face: '#ffeadb' },
  star: { body: '#e6dbff', edge: '#b394f0', face: '#fff1e6' },
  princess: { body: '#fff0c4', edge: '#f2c14e', face: '#ffeadb' },
}

function tierOf(petals: number): keyof typeof TIERS {
  if (petals <= 3) return 'bud'
  if (petals <= 6) return 'flower'
  if (petals <= 9) return 'star'
  return 'princess'
}

/** Each kind also has its own mark, so colour is never the only difference. */
function Emblem({ tier }: { tier: keyof typeof TIERS }) {
  switch (tier) {
    case 'bud':
      return <path d="M8 24 Q8 8 25 8 Q25 24 8 24z" fill="#8fd19a" stroke="#5fae6d" strokeWidth={1.5} />
    case 'flower':
      return (
        <g fill="#ff7fac">
          {[0, 72, 144, 216, 288].map((r) => (
            <circle key={r} cx={16} cy={10.5} r={4.6} transform={`rotate(${r} 16 16)`} />
          ))}
          <circle cx={16} cy={16} r={3.6} fill="#fff2b8" />
        </g>
      )
    case 'star':
      return <path d="M16 5l3.4 7.2 7.6.9-5.6 5.3 1.5 7.7L16 22.300l-6.9 3.8 1.5-7.700L5 13.100l7.6-.9z" fill="#ffd166" stroke="#e5a92b" strokeWidth={1.2} />
    case 'princess':
      return <path d="M5 24V10l6 6 5-9 5 9 6-6v14z" fill="#ffc531" stroke="#d99a16" strokeWidth={1.5} strokeLinejoin="round" />
  }
}

function BigNumber({ children }: { children: string | number }) {
  return (
    <text
      x={50}
      y={96}
      textAnchor="middle"
      fontSize={33}
      fontWeight={800}
      fill="#6b3f63"
      stroke="#fff"
      strokeWidth={6}
      paintOrder="stroke"
      strokeLinejoin="round"
    >
      {children}
    </text>
  )
}

function Fairy({ petals }: { petals: number }) {
  const tier = tierOf(petals)
  const { body, edge, face } = TIERS[tier]
  return (
    <>
      <rect x={3} y={3} width={94} height={94} rx={24} fill={body} stroke={edge} strokeWidth={3} />
      {/* Under the petals: every one of them has to be countable. */}
      <g transform="translate(1 1) scale(0.8)">
        <Emblem tier={tier} />
      </g>
      <Petals count={petals} cx={50} cy={35} radius={23.5} length={8} />
      <circle cx={50} cy={35} r={18.5} fill={face} />
      <Picture name={`${tier}__face`} x={31.5} y={16.5} width={37} height={37} clipPath="circle(50%)">
        <g fill="#5b3b52">
          <circle cx={43} cy={36} r={2.6} />
          <circle cx={57} cy={36} r={2.6} />
          <path d="M45 42 q5 5 10 0" stroke="#5b3b52" strokeWidth={2} fill="none" strokeLinecap="round" />
        </g>
      </Picture>
      <circle cx={50} cy={35} r={18.5} fill="none" stroke={edge} strokeWidth={1.5} />
      <BigNumber>{petals}</BigNumber>
    </>
  )
}

function Caterpillar({ bites }: { bites: number }) {
  return (
    <>
      <rect x={3} y={3} width={94} height={94} rx={24} fill="#f1fbe4" stroke="#9ccf73" strokeWidth={3} strokeDasharray="7 5" />
      <Picture name="mogu" x={9} y={8} width={60} height={64}>
        <g fill="#a9dd86" stroke="#6fae4d" strokeWidth={2}>
          <circle cx={72} cy={50} r={11} />
          <circle cx={60} cy={46} r={13} />
          <circle cx={35} cy={38} r={19} />
        </g>
        <g stroke="#4c6b39" strokeWidth={2} fill="none" strokeLinecap="round">
          <path d="M25 36 q3 3 6 0 M39 36 q3 3 6 0 M32 45 q3 3 6 0" />
        </g>
      </Picture>
      <g fill="#ff8fb8" stroke="#fff" strokeWidth={1}>
        {Array.from({ length: bites }, (_, i) => (
          <circle key={i} cx={82 - (bites - 1 - i) * 13} cy={18} r={5.5} />
        ))}
      </g>
      <BigNumber>{`−${bites}`}</BigNumber>
    </>
  )
}

/** Drawn with other wings than ひら, who helps: this one is all the colours of the rainbow. */
function RainbowButterfly() {
  return (
    <>
      <rect x={3} y={3} width={94} height={94} rx={24} fill="#fffdf0" stroke="#ffc94d" strokeWidth={3} strokeDasharray="7 5" />
      <Picture name="rainbow" x={9} y={5} width={82} height={63}>
        <g stroke="#fff" strokeWidth={1.5}>
          {[1, -1].map((side) => (
            <g key={side} transform={`translate(50 0) scale(${side} 1)`}>
              <path d="M3 38 C10 6 44 2 42 26 C41 40 20 44 3 42z" fill="#ff8fb8" />
              <path d="M3 38 C11 13 36 10 35 26 C34 36 18 41 3 42z" fill="#ffd166" />
              <path d="M3 39 C11 21 28 18 27 28 C26 35 15 39 3 41z" fill="#9be08f" />
              <path d="M3 43 C20 42 38 48 32 60 C25 71 7 62 3 48z" fill="#b394f0" />
              <path d="M3 44 C16 44 28 49 24 57 C19 64 7 58 3 48z" fill="#7cc8f5" />
            </g>
          ))}
        </g>
        <rect x={46.5} y={30} width={7} height={33} rx={3.5} fill="#8a5f7f" />
        <path d="M48 24 Q44 14 38 13 M52 24 Q56 14 62 13" stroke="#8a5f7f" strokeWidth={2} fill="none" strokeLinecap="round" />
        <circle cx={50} cy={27} r={8} fill="#ffeadb" stroke="#8a5f7f" strokeWidth={1.5} />
        <g fill="#5b3b52">
          <circle cx={47} cy={27} r={1.3} />
          <circle cx={53} cy={27} r={1.3} />
        </g>
      </Picture>
      <text x={50} y={94} textAnchor="middle" fontSize={26} fontWeight={800} fill="#6b3f63" stroke="#fff" strokeWidth={6} paintOrder="stroke" strokeLinejoin="round">
        {S.double}
      </text>
    </>
  )
}

/** Planted in the ground, eyes shut: it looks like something that stays where it is. */
function Sleeper() {
  return (
    <>
      <rect x={3} y={3} width={94} height={94} rx={24} fill="#dff0d4" stroke="#8fbf7f" strokeWidth={3} />
      <Picture name="sleeper" x={3} y={10} width={82} height={84}>
        <path d="M5 74 Q50 60 95 74 V77 Q95 95 73 95 H27 Q5 95 5 77z" fill="#c9a27e" />
        <path d="M50 78 V64" stroke="#5fae6d" strokeWidth={6} strokeLinecap="round" />
        <path d="M48 78 Q24 80 18 62 Q40 58 48 78z M52 78 Q76 80 82 62 Q60 58 52 78z" fill="#8fd19a" stroke="#5fae6d" strokeWidth={2} />
        <path d="M50 12 C64 22 74 36 72 50 C70 64 60 68 50 68 C40 68 30 64 28 50 C26 36 36 22 50 12z" fill="#e9d9ff" stroke="#a98be0" strokeWidth={2.5} />
        <path d="M50 12 C42 24 38 34 39 44 M50 12 C58 24 62 34 61 44" fill="none" stroke="#c7aef2" strokeWidth={2.5} strokeLinecap="round" />
        <g stroke="#5b3b52" strokeWidth={2.4} fill="none" strokeLinecap="round">
          <path d="M37 50 q4 4 8 0 M55 50 q4 4 8 0 M47.500 58 q2.500 2 5 0" />
        </g>
        <g fill="#ff9cc2" opacity={0.7}>
          <circle cx={36} cy={57} r={3} />
          <circle cx={64} cy={57} r={3} />
        </g>
      </Picture>
      <g fill="none" stroke="#8a63d8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M73 27 h8 l-8 9 h8" strokeWidth={3} />
        <path d="M83 13 h6 l-6 7 h6" strokeWidth={2.500} />
      </g>
    </>
  )
}

function Drawing({ kind, value }: Pick<Piece, 'kind' | 'value'>) {
  switch (kind) {
    case 'fairy':
      return <Fairy petals={value} />
    case 'caterpillar':
      return <Caterpillar bites={value} />
    case 'rainbow':
      return <RainbowButterfly />
    case 'sleeper':
      return <Sleeper />
  }
}

export function PieceArt({ piece }: { piece: Pick<Piece, 'kind' | 'value'> }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <Drawing kind={piece.kind} value={piece.value} />
    </svg>
  )
}

/** ひら, the helping butterfly. */
export function ButterflyArt() {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <Picture name="hira" width={100} height={100}>
        <g stroke="#fff" strokeWidth={2}>
          <ellipse cx={30} cy={36} rx={24} ry={20} fill="#ff9cc2" transform="rotate(25 30 36)" />
          <ellipse cx={70} cy={36} rx={24} ry={20} fill="#7cc8f5" transform="rotate(-25 70 36)" />
          <ellipse cx={35} cy={66} rx={15} ry={13} fill="#ffc4dc" />
          <ellipse cx={65} cy={66} rx={15} ry={13} fill="#b5e2fb" />
        </g>
        <rect x={46} y={26} width={8} height={48} rx={4} fill="#8a5f7f" />
      </Picture>
    </svg>
  )
}

/** ルル, the guide. */
export function GuideFairyArt() {
  return (
    <svg viewBox="0 0 200 220" aria-hidden="true">
      <Picture name="lulu" width={200} height={220}>
        <g fill="#c4e9fb" stroke="#8fcdee" strokeWidth={3}>
          <ellipse cx={42} cy={128} rx={38} ry={24} transform="rotate(25 42 128)" />
          <ellipse cx={158} cy={128} rx={38} ry={24} transform="rotate(-25 158 128)" />
        </g>
        <path d="M100 118 Q132 128 140 200 H60 Q68 128 100 118z" fill="#a8e4dc" stroke="#6fbfb5" strokeWidth={3} />
        <circle cx={100} cy={72} r={54} fill="#ffa9c6" stroke="#ea7fa6" strokeWidth={3} />
        <circle cx={100} cy={82} r={42} fill="#ffe3d3" />
        <g fill="#5b3b52">
          <ellipse cx={82} cy={82} rx={6} ry={8} />
          <ellipse cx={118} cy={82} rx={6} ry={8} />
        </g>
        <path d="M90 100 Q100 113 110 100z" fill="#e0607f" />
      </Picture>
    </svg>
  )
}
