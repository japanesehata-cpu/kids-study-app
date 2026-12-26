import { Picture } from './Picture'
import type { PictureName } from './pictures'

export type CocoPose = 'stand' | 'cue' | 'joy'
const POSES: Record<CocoPose, PictureName> = { stand: 'coco', cue: 'coco__cue', joy: 'coco__joy' }

/** The princess of まほうの スープやさん. The poses share one frame, so changing between them
 * moves only her arms and face; all are there from the start, or the change could flicker. */
export function CocoArt({ pose }: { pose: CocoPose }) {
  return (
    <svg viewBox="0 0 354 535" aria-hidden="true">
      {(Object.keys(POSES) as CocoPose[]).map((name) => (
        <g key={name} opacity={name === pose ? 1 : 0}>
          <Picture name={POSES[name]} width={354} height={535}>
            <DrawnCoco pose={name} />
          </Picture>
        </g>
      ))}
    </svg>
  )
}

const ARMS: Record<CocoPose, string> = {
  stand: 'M112 306 62 392M218 306 252 380',
  cue: 'M112 306 62 392M218 306 290 262V212',
  joy: 'M112 306 42 226M218 306 288 226',
}

function DrawnCoco({ pose }: { pose: CocoPose }) {
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d="M70 130Q30 300 62 350H268Q300 300 260 130z" fill="#c98f6b" />
      <path d="M140 460v50M190 460v50" stroke="#ffd8c2" strokeWidth={26} />
      <path d="M165 280Q220 290 262 460H68Q110 290 165 280z" fill="#bfe6fb" />
      <path d={ARMS[pose]} stroke="#ffd8c2" strokeWidth={24} fill="none" />
      <path d="M120 300H210L232 430Q165 450 98 430z" fill="#ffb3cb" />
      <circle cx={165} cy={200} r={82} fill="#ffe3d3" />
      <path d="M82 190Q86 112 165 112 244 112 248 190 200 176 186 140 150 182 82 190z" fill="#c98f6b" />
      <path d="M88 124 78 90Q34 70 64 34 100 0 165 8 230 0 266 34 296 70 252 90L242 124z" fill="#fff" stroke="#e5c9d4" strokeWidth={4} />
      <path d="M138 104 132 72 150 86 165 64 180 86 198 72 192 104z" fill="#ffd45e" />
      <g fill="#5b3b52">
        <ellipse cx={132} cy={212} rx={9} ry={13} />
        <ellipse cx={198} cy={212} rx={9} ry={13} />
      </g>
      <path d="M148 240Q165 266 182 240z" fill="#e0607f" />
    </g>
  )
}
