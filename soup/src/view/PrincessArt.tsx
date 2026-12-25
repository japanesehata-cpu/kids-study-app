import { usePicture } from './pictures'
import { Crown } from './shapes'

const SKIN = { fill: '#ffe2cf', edge: '#6e4436' }

/** ココ, who runs the kitchen. `fingers` counts what is in the pot, the way the child counts.
 * `whole` shows her down to the shoes; in the kitchen she stands behind the pot. */
export function PrincessArt({ fingers, whole = false }: { fingers?: number; whole?: boolean }) {
  const { url, onError } = usePicture('princess')
  if (!url) return <DrawnPrincess fingers={fingers} />
  return (
    <svg viewBox={whole ? '20 -8 144 284' : '0 0 200 220'} aria-hidden="true" overflow="visible">
      <image href={url} x={21} y={-7} width={142} height={281} onError={onError} />
      {fingers !== undefined && (
        <g>
          {/* Covers the arm that the picture shows behind her back. */}
          <path d="M126 173Q128 190 146 184 166 176 172 128" stroke={SKIN.edge} strokeWidth={17} fill="none" />
          <path d="M126 172Q128 190 146 184 166 176 172 126" stroke={SKIN.fill} strokeWidth={14} fill="none" />
          <Hand fingers={fingers} />
        </g>
      )}
    </svg>
  )
}

function DrawnPrincess({ fingers }: { fingers?: number }) {
  return (
    <svg viewBox="0 0 200 220" aria-hidden="true" overflow="visible">
      <path d="M48 92Q30 160 44 178 60 186 66 160M152 92Q170 160 156 178 140 186 134 160" fill="#c98f6b" stroke="#a56d4b" strokeWidth={3} />
      <path d="M100 124Q138 130 150 214H50Q62 130 100 124z" fill="#bfe6fb" stroke="#77b9de" strokeWidth={3} strokeLinejoin="round" />
      <path d="M78 146H122L132 206Q100 216 68 206z" fill="#ff9dc0" stroke="#e0669a" strokeWidth={3} strokeLinejoin="round" />
      <path d="M100 176q-9-13-14-4 0 8 14 16 14-8 14-16-5-9-14 4z" fill="#fff" />
      <path d="M66 146Q48 158 44 178" stroke="#ffd8c2" strokeWidth={13} strokeLinecap="round" fill="none" />
      <circle cx={100} cy={82} r={51} fill="#c98f6b" stroke="#a56d4b" strokeWidth={3} />
      <circle cx={100} cy={90} r={42} fill="#ffe3d3" />
      <path d="M57 88Q60 50 100 50 140 50 143 88 124 76 114 62 96 80 57 88z" fill="#c98f6b" />
      <g fill="#5b3b52">
        <ellipse cx={83} cy={94} rx={6} ry={8} />
        <ellipse cx={117} cy={94} rx={6} ry={8} />
      </g>
      <g fill="#fff">
        <circle cx={85} cy={91} r={2.5} />
        <circle cx={119} cy={91} r={2.5} />
      </g>
      <path d="M90 107Q100 121 110 107z" fill="#e0607f" />
      <g fill="#ff9db5" opacity={0.6}>
        <circle cx={70} cy={106} r={7} />
        <circle cx={130} cy={106} r={7} />
      </g>
      <g fill="#fff" stroke="#d9bccb" strokeWidth={3}>
        <path d="M66 42Q42 38 48 16 60 2 76 10 86-8 102-6 118-8 126 10 144 2 152 18 156 38 134 42z" strokeLinejoin="round" />
        <path d="M66 40h68v12q-34-8-68 0z" />
      </g>
      <g transform="translate(100 36) scale(.62)"><Crown /></g>
      {fingers === undefined ? (
        <path d="M134 146Q152 158 156 178" stroke="#ffd8c2" strokeWidth={13} strokeLinecap="round" fill="none" />
      ) : (
        <g>
          <path d="M134 148Q160 154 172 128" stroke="#ffd8c2" strokeWidth={13} strokeLinecap="round" fill="none" />
          <Hand fingers={fingers} />
        </g>
      )}
    </svg>
  )
}

function Hand({ fingers }: { fingers: number }) {
  return (
    <g transform="translate(176 110)">
      <g stroke={SKIN.edge} strokeWidth={12} strokeLinecap="round">
        {[-13, 0, 13].slice(0, fingers).map((x) => (
          <path key={x} d={`M${x * 0.7}-10 ${x * 1.3}-38`} />
        ))}
      </g>
      <g stroke={SKIN.fill} strokeWidth={9} strokeLinecap="round">
        {[-13, 0, 13].slice(0, fingers).map((x) => (
          <path key={x} d={`M${x * 0.7}-8 ${x * 1.3}-38`} />
        ))}
      </g>
      <ellipse rx={18} ry={16} fill={SKIN.fill} stroke={SKIN.edge} strokeWidth={1.5} />
      <path d="M-11 2Q0 10 11 1" stroke={SKIN.edge} strokeWidth={1.5} strokeLinecap="round" fill="none" />
    </g>
  )
}
