import { motion, useAnimationControls, type AnimationDefinition } from 'framer-motion'
import type { CSSProperties, ReactNode } from 'react'
import { BigButton } from '../../shared/BigButton'
import { visitorCount, type Garden } from '../rules/garden'
import type { GuestId } from '../rules/guests'
import { FlowerArt } from './FlowerArt'
import { GuestArt } from './GuestArt'
import { playPick } from './sounds'
import { S } from './strings'
import { VisitorArt } from './VisitorArt'
import { VISITORS } from './visitors'

const PER_ROW = 8

/** Rows of flowers, back to front, each planted a little unevenly but always the same way. */
function spot(i: number) {
  const rowIndex = Math.floor(i / PER_ROW)
  const inRow = i % PER_ROW
  const wobble = Math.sin(i * 12.9) * 2.2
  return {
    left: `${3 + inRow * 11.3 + (rowIndex % 2) * 4 + wobble}%`,
    top: `${25 + rowIndex * 11.5 + Math.cos(i * 7.3) * 1.5}%`,
    zIndex: rowIndex * 2,
  }
}

/** Measured from the edge each one is near, so that nobody is cut off on a short phone. */
const VISITOR_SPOTS = [
  { left: '10%', bottom: '4%' },
  { left: '66%', top: '6%' },
  { left: '40%', bottom: '2%' },
  { left: '22%', top: '7%' },
  { left: '70%', bottom: '5%' },
  { left: '44%', top: '3%' },
]

/** At the sides, between the animals above and below: as tall as fits there on any phone. */
const GUEST_SPOTS: Record<GuestId, CSSProperties> = {
  smallPrincess: { left: '1%', top: '25.5%' },
  rainbowQueen: { right: '1%', top: '26%' },
  mermaid: { left: '1%', top: '51%' },
  ballerina: { right: '1%', top: '51.5%' },
}

const HOP: AnimationDefinition = { y: [0, -34, 0, -16, 0], rotate: [0, -10, 10, -6, 0], transition: { duration: 0.8 } }
const TWIRL: AnimationDefinition = { y: [0, -14, 0], rotateY: [0, 360], transition: { duration: 0.8 }, transitionEnd: { rotateY: 0 } }

export function GardenScreen({ garden, guests, onHome, onPlay }: { garden: Garden; guests: GuestId[]; onHome: () => void; onPlay: () => void }) {
  return (
    <div className="screen garden">
      <header className="title-row">
        <BigButton className="icon" label={S.home} onClick={onHome}>
          🏠
        </BigButton>
        <h1>
          {S.garden}
          <small>{garden.total > 0 ? S.flowerCount(garden.total) : S.gardenEmpty}</small>
        </h1>
      </header>
      <div className="meadow">
        {garden.recent.map((petals, i) => (
          <span key={i} className="planted" style={spot(i)}>
            <FlowerArt petals={petals} stem golden={garden.golden[i]} />
          </span>
        ))}
        {VISITORS.slice(0, visitorCount(garden.total)).map(({ picture }, i) => (
          <Friend key={picture} className="visitor" name={S.visitors[i]} style={VISITOR_SPOTS[i]} answer={HOP}>
            <VisitorArt index={i} />
          </Friend>
        ))}
        {guests.map((guest) => (
          <Friend key={guest} className="visitor guest" name={S.guests[guest]} style={GUEST_SPOTS[guest]} answer={TWIRL}>
            <GuestArt guest={guest} />
          </Friend>
        ))}
      </div>
      <BigButton className="main" onClick={onPlay}>
        {S.play}
      </BigButton>
    </div>
  )
}

interface FriendProps {
  className: string
  name: string
  style: CSSProperties
  /** What they do when tapped. */
  answer: AnimationDefinition
  children: ReactNode
}

function Friend({ className, name, style, answer, children }: FriendProps) {
  const body = useAnimationControls()
  return (
    <motion.button
      type="button"
      className={className}
      style={style}
      aria-label={name}
      animate={body}
      onClick={() => {
        playPick()
        void body.start(answer)
      }}
    >
      {children}
    </motion.button>
  )
}
