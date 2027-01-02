import { useLayoutEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from 'react'
import type { Tool } from '../rules/tools'
import { CLOUD, WATER, type Layout, type Zone } from './motion/layout'
import { POT_RIM, STALK, sizeOf } from './motion/sizes'
import { POSES, type State } from './motion/track'
import { PictureArt } from './PictureArt'
import { TOOL_EMOJI, usePicture } from './pictures'
import { place as put } from './useScript'

const units = (n: number) => `calc(var(--u) * ${n})`

/** The ground, the water and the sky over it, all in the units of motion/layout.ts. Its parent
 * has the class `stage` and gives the size. */
export function World({ layout, children }: { layout: Layout; children: ReactNode }) {
  return (
    <div className="world" style={{ '--w': layout.width } as CSSProperties}>
      {layout.zones.map((zone, i) => (
        <BehindArt key={i} zone={zone} />
      ))}
      {children}
      {layout.zones.map((zone, i) => zone.place === 'river' && <WaterArt key={i} zone={zone} />)}
      {layout.grounds.map((ground, i) => (
        <GroundArt key={i} {...ground} first={i === 0} last={i === layout.grounds.length - 1} />
      ))}
      {/* Under the grass at the foot of a cliff it is all the same earth, without an edge. */}
      {layout.zones.map(({ place, left, right, from, to }, i) =>
        (place === 'cliff' || place === 'drop') && <span key={i} className="seam" style={{ left: units((place === 'cliff' ? right : left) - 9), top: units(-(Math.min(from, to) - 28)) }} />,
      )}
    </div>
  )
}

const DROPS = Array.from({ length: 16 }, (_, i) => ({ left: ((i * 37) % 97) + 1, delay: -((i * 0.29) % 1), size: 9 + (i % 3) * 2 }))

function BehindArt({ zone: { place, left, right, from } }: { zone: Zone }) {
  const box = { left: units(left), width: units(right - left), bottom: units(from) }
  if (place === 'hole') return <span className="hole" style={{ left: units(left - 12), width: units(right - left + 24), top: units(-(from - 4)) }} />
  if (place !== 'rain') return null
  return (
    <>
      <span className="rain" style={{ ...box, height: units(CLOUD) }}>
        {DROPS.map(({ left: at, delay, size }, i) => (
          <span key={i} style={{ left: `${at}%`, width: units(size), height: units(size * 1.3), animationDelay: `${delay}s` }}>
            <PictureArt name="drop" emoji="💧" />
          </span>
        ))}
      </span>
      <span className="cloud" style={{ left: units(left - 14), width: units(right - left + 28), height: units((right - left) * 0.62), bottom: units(from + CLOUD - 22) }}>
        <PictureArt name="cloud" emoji="🌧️" />
      </span>
    </>
  )
}

const WaterArt = ({ zone: { left, right, from } }: { zone: Zone }) => {
  const { url, onError } = usePicture('water')
  return (
    <span className={url ? 'water' : 'water plain'} style={{ left: units(left - 14), width: units(right - left + 28), top: units(-(from + WATER + 4)) }}>
      {url && <img src={url} alt="" draggable={false} onError={onError} />}
    </span>
  )
}

/* On the picture of the ground: the grass sticks out so far over the earth at both sides, and
 * its blades so far over the line on which she walks. */
const LIP = 5
const BLADES = 8.6

/** The picture is longer than any screen. A piece with one end in sight hangs on that end; one
 * with two shows it from both, and they fade into each other. */
function GroundArt({ left, right, y, first, last }: { left: number; right: number; y: number; first: boolean; last: boolean }) {
  const { url, onError } = usePicture('ground')
  if (!url) return <span className="ground plain" style={{ left: units(left), width: units(right - left), top: units(-y) }} />
  const sides = first && last ? ['from-middle'] : first ? ['from-right'] : last ? ['from-left'] : ['from-left', 'from-right faded']
  return (
    <span className="ground" style={{ left: units(left - LIP), width: units(right - left + 2 * LIP), top: units(-(y + BLADES)) }}>
      {sides.map((side) => (
        <img key={side} className={side} src={url} alt="" draggable={false} onError={onError} />
      ))}
    </span>
  )
}

/** Anything that moves. `state` is where it rests; while a script is playing, the script moves it. */
export function Mover({ state, element, className, children }: { state: State; element?: RefObject<HTMLSpanElement | null>; className: string; children: ReactNode }) {
  const own = useRef<HTMLSpanElement>(null)
  const target = element ?? own
  useLayoutEffect(() => put(target.current, state), [state, target])
  return (
    <span className={`mover ${className}`} ref={target}>
      {children}
    </span>
  )
}

/** All the poses lie on top of each other, so that none is missing for a moment when it changes. */
export const CatArt = () => (
  <span className="cat-art">
    {POSES.map((pose) => (
      <span key={pose} className={`pose ${pose}`}>
        <PictureArt name={`cat-${pose}`} emoji="🐱" />
      </span>
    ))}
  </span>
)

/** When the cat sits in it, its near side is drawn once more, in front of her. */
export function ToolMover({ tool, zone, state, front, element, over }: {
  tool: Tool; zone: number; state: State; front: boolean; element?: RefObject<HTMLSpanElement | null>; over?: RefObject<HTMLSpanElement | null>
}) {
  return (
    <>
      <Mover className="tool" state={state} element={element}>
        <ToolArt tool={tool} zone={zone} />
      </Mover>
      {front && (
        <Mover className={`over ${tool}`} state={state} element={over}>
          <ToolArt tool={tool} zone={zone} />
        </Mover>
      )}
    </>
  )
}

function ToolArt({ tool, zone }: { tool: Tool; zone: number }) {
  const { width, height } = sizeOf(tool, zone)
  return (
    <span className="tool-art" style={{ width: units(width), height: units(height), left: units(-width / 2) }}>
      {tool === 'sprout' && (
        <span className="stalk" style={{ bottom: units(POT_RIM - 6), height: `calc(var(--u) * ${STALK + 6} * var(--grow))` }}>
          <span style={{ height: units(STALK + 6) }}>
            <PictureArt name="beanstalk" emoji="🌿" />
          </span>
        </span>
      )}
      <PictureArt name={`tool-${tool}`} emoji={TOOL_EMOJI[tool]} />
    </span>
  )
}

/** Sky and hills far away, in the light of the hour. */
export function Backdrop({ daytime }: { daytime: string }) {
  const { url, onError } = usePicture('backdrop')
  return <span className={`backdrop ${daytime}`}>{url && <img src={url} alt="" draggable={false} onError={onError} />}</span>
}
