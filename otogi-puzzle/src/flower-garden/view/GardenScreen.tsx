import { AnimatePresence, motion, useAnimationControls, type AnimationDefinition } from 'framer-motion'
import { useState, type CSSProperties, type ReactNode } from 'react'
import { BigButton } from '../../shared/BigButton'
import type { Garden } from '../rules/garden'
import type { GuestId } from '../rules/guests'
import { PLACES, RESIDENTS, placeOf, residentCount, residentsOf, towardsNext } from '../rules/residents'
import { FlowerArt } from './FlowerArt'
import { GuestArt } from './GuestArt'
import { IconArt } from './IconArt'
import { pictureSrc } from './pictures'
import { ResidentArt } from './ResidentArt'
import { SPOTS, type Spot } from './residents'
import { playPick } from './sounds'
import { S } from './strings'

const PER_ROW = 8

/** On the ground of the picture, wherever that is on this screen (flower-garden.css, .place). */
const standing = ({ left, down }: Spot): CSSProperties => ({ left: `${left}%`, '--down': down / 100, zIndex: Math.round(down * 2) + 20 }) as CSSProperties

/** Rows of flowers, back to front, each planted a little unevenly but always the same way. */
function spot(i: number): Spot {
  const rowIndex = Math.floor(i / PER_ROW)
  const wobble = Math.sin(i * 12.9) * 2
  return { left: 16 + (i % PER_ROW) * 9.2 + (rowIndex % 2) * 3.6 + wobble * 0.7, down: 27 + rowIndex * 13 + Math.cos(i * 7.3) * 1.5 }
}

/** At the sides, clear of the animals behind and in front. */
const GUEST_SPOTS: Record<GuestId, Spot> = {
  smallPrincess: { left: 11, down: 42 },
  rainbowQueen: { left: 89, down: 43 },
  mermaid: { left: 11, down: 76 },
  ballerina: { left: 89, down: 77 },
}

const HOP: AnimationDefinition = { y: [0, -34, 0, -16, 0], rotate: [0, -10, 10, -6, 0], transition: { duration: 0.8 } }
const TWIRL: AnimationDefinition = { y: [0, -14, 0], rotateY: [0, 360], transition: { duration: 0.8 }, transitionEnd: { rotateY: 0 } }

interface Props {
  garden: Garden
  points: number
  guests: GuestId[]
  onHome: () => void
  onPlay: () => void
}

/** The places the residents live in, one to a screen. */
export function GardenScreen({ garden, points, guests, onHome, onPlay }: Props) {
  const count = residentCount(points)
  const open = count > 0 ? placeOf(count - 1) : 0
  const [place, setPlace] = useState(open)
  const [way, setWay] = useState(0)
  const id = PLACES[place]
  const go = (step: 1 | -1) => {
    setWay(step)
    setPlace(place + step)
  }
  return (
    <div className="screen garden">
      <AnimatePresence initial={false} custom={way}>
        <motion.div
          key={id}
          className={`place ${id}`}
          style={{ backgroundImage: `url(${pictureSrc(id)})` }}
          custom={way}
          variants={{ from: (step: number) => ({ x: `${step * 100}%` }), here: { x: 0 }, to: (step: number) => ({ x: `${step * -100}%` }) }}
          initial="from"
          animate="here"
          exit="to"
          transition={{ duration: 0.45, ease: 'easeInOut' }}
        >
          {id === 'garden' &&
            garden.recent.map((petals, i) => (
              <span key={i} className="stands planted" style={standing(spot(i))}>
                <FlowerArt petals={petals} stem golden={garden.golden[i]} />
              </span>
            ))}
          {id === 'garden' &&
            guests.map((guest) => (
              <Friend key={guest} className="guest" name={S.guests[guest]} spot={GUEST_SPOTS[guest]} answer={TWIRL}>
                <GuestArt guest={guest} />
              </Friend>
            ))}
          {residentsOf(place).map(
            (index, i) =>
              index < count && (
                <Friend key={index} name={S.residents[RESIDENTS[index]]} spot={SPOTS[id][i]} answer={HOP} newest={index === count - 1}>
                  <ResidentArt index={index} />
                </Friend>
              ),
          )}
        </motion.div>
      </AnimatePresence>

      <header className="title-row">
        <BigButton className="icon" label={S.home} onClick={onHome}>
          <IconArt icon="home" />
        </BigButton>
        <h1 className="on-picture">
          {S.places[id]}
          {id === 'garden' && <small>{garden.total > 0 ? S.flowerCount(garden.total) : S.gardenEmpty}</small>}
        </h1>
      </header>

      <footer className="garden-foot">
        <NextOne points={points} />
        <div className="garden-buttons">
          <BigButton className={`icon arrow back${place === 0 ? ' gone' : ''}`} label={S.before} onClick={() => go(-1)}>
            <IconArt icon="arrow" />
          </BigButton>
          <BigButton className="main" onClick={onPlay}>
            {S.play}
          </BigButton>
          <BigButton className={`icon arrow${place === open ? ' gone' : ''}`} label={S.after} onClick={() => go(1)}>
            <IconArt icon="arrow" />
          </BigButton>
        </div>
      </footer>
    </div>
  )
}

/** A reason to play on: who might that be? */
function NextOne({ points }: { points: number }) {
  const next = towardsNext(points)
  if (!next) return null
  return (
    <div className="coming in-garden">
      <span className="coming-one">
        <ResidentArt index={next.index} shadow />
      </span>
      <span className="coming-text">
        <span className="coming-bar">
          <i style={{ transform: `scaleX(${next.have / next.need})` }} />
        </span>
        <small>{S.nextComes(next.need - next.have)}</small>
      </span>
    </div>
  )
}

interface FriendProps {
  className?: string
  name: string
  spot: Spot
  /** What they do when tapped. */
  answer: AnimationDefinition
  newest?: boolean
  children: ReactNode
}

function Friend({ className = '', name, spot: place, answer, newest = false, children }: FriendProps) {
  const controls = useAnimationControls()
  const [told, setTold] = useState(0)
  return (
    <button
      type="button"
      className={`stands friend ${className}`}
      style={standing(place)}
      aria-label={name}
      onClick={() => {
        playPick()
        setTold(told + 1)
        void controls.start(answer)
      }}
    >
      <motion.span className="friend-body" animate={controls}>
        <span className="friend-sway">{children}</span>
      </motion.span>
      {told > 0 && (
        <motion.span key={told} className="friend-name" initial={{ opacity: 0, y: 8, scale: 0.7 }} animate={{ opacity: [0, 1, 1, 0], y: 0, scale: 1 }} transition={{ duration: 2, times: [0, 0.1, 0.8, 1] }}>
          {name}
        </motion.span>
      )}
      {newest && <span className="star newest" />}
    </button>
  )
}
