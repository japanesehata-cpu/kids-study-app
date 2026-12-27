import type { Instrument } from '../rules/members'
import { PictureArt } from './PictureArt'

const INSTRUMENT_EMOJI: Record<Instrument, string> = { drum: '🥁', bell: '🔔', marimba: '🎹', harp: '🪕', tambourine: '🪘' }
export const InstrumentArt = ({ instrument }: { instrument: Instrument }) => <PictureArt name={`instrument-${instrument}`} emoji={INSTRUMENT_EMOJI[instrument]} />

const POSES = ['up', 'down', 'joy'] as const
export type Pose = (typeof POSES)[number]

/** ココ, who leads the parade. */
export function ConductorArt({ pose = 'up' }: { pose?: Pose }) {
  return (
    <span className="conductor-art">
      {/* All are there from the start: a picture swapped in later could flicker. */}
      {POSES.map((p) => (
        <span key={p} style={{ opacity: p === pose ? 1 : 0 }}>
          <PictureArt name={`conductor-${p}`} emoji="👸" />
        </span>
      ))}
    </span>
  )
}
