import { motion } from 'framer-motion'
import { useEffect, useRef, useState, type CSSProperties, type RefObject } from 'react'
import { BigButton } from '../lib/BigButton'
import { ROOMS, lovedBy, roomOf, seatOf, type Friend as FriendData, type Species } from '../rules/friends'
import type { Ingredient } from '../rules/ingredients'
import { Friend } from './Friend'
import { IconArt } from './IconArt'
import { IngredientArt } from './IngredientArt'
import { usePicture } from './pictures'
import { PotArt } from './PotArt'
import { SoupHeader } from './SoupHeader'
import { playHold, playParty } from './sounds'
import { INGREDIENT_NAMES, S, SPECIES_NAMES } from './strings'
import { useJoy } from './useJoy'
import { createTouches, useCarry, type Touches } from './useCarry'

interface Props {
  friends: FriendData[]
  shelf: Ingredient[]
  onPlace: (species: Species, x: number, y: number) => void
  onHome: () => void
  onKitchen: () => void
}

/** Less than elsewhere: friends are moved by small steps, too. */
const SLACK = 20

/** Turns the colours of the picture, in degrees, so that every room looks like another one. */
const HUES = [0, -60, 160, -130, 40, -95]
/** The dance of a full room starts when the child has seen who is there. */
const PARTY_AFTER_MS = 500

export function CastleScreen({ friends, shelf, onPlace, onHome, onKitchen }: Props) {
  const residentOf = (species: Species) => friends.find((f) => f.species === species)
  const isOpen = (species: Species) => shelf.includes(lovedBy(species))
  const rooms = ROOMS.flatMap((room, i) => (room.some((s) => residentOf(s) || isOpen(s)) ? [i] : []))
  const [at, setAt] = useState(() => {
    const last = friends.at(-1)
    return last ? rooms.indexOf(roomOf(last.species)) : 0
  })
  const room = rooms[at]
  const isFull = ROOMS[room].every(residentOf)
  const floor = useRef<HTMLDivElement>(null)
  const [touches] = useState(createTouches)

  useEffect(() => {
    if (!isFull) return
    const timer = setTimeout(playParty, PARTY_AFTER_MS)
    return () => clearTimeout(timer)
  }, [room, isFull])

  return (
    <div className="screen soup-castle">
      <SoupHeader onHome={onHome} />
      <div className="soup-room">
        <span className="soup-room-art" style={{ filter: `hue-rotate(${HUES[room]}deg)` }}>
          <RoomArt />
        </span>
        <div className="soup-floor" ref={floor}>
          {ROOMS[room].map((species) => {
            const friend = residentOf(species)
            return friend ? (
              <Resident key={species} friend={friend} dances={isFull} floor={floor} touches={touches} onPlace={(x, y) => onPlace(species, x, y)} />
            ) : (
              <Seat key={species} species={species} open={isOpen(species)} />
            )
          })}
        </div>
        {isFull && <Hearts key={room} />}
      </div>
      <div className="soup-castle-buttons">
        <BigButton className={`icon soup-arrow${at === 0 ? ' gone' : ''}`} label={S.previousRoom} onClick={() => setAt(Math.max(0, at - 1))}>
          <IconArt icon="arrow" back />
        </BigButton>
        <BigButton className="soup-again" label={S.kitchen} onClick={onKitchen}>
          <PotArt pot={[]} stirred={0} />
        </BigButton>
        <BigButton className={`icon soup-arrow${at === rooms.length - 1 ? ' gone' : ''}`} label={S.nextRoom} onClick={() => setAt(Math.min(rooms.length - 1, at + 1))}>
          <IconArt icon="arrow" />
        </BigButton>
      </div>
    </div>
  )
}

const place = ({ x, y }: { x: number; y: number }): CSSProperties => ({ left: `${x * 100}%`, top: `${y * 100}%`, zIndex: Math.round(y * 100) })

/** Waits for somebody who has not come yet, and shows what they love as soon as it can be had. */
function Seat({ species, open }: { species: Species; open: boolean }) {
  const loved = lovedBy(species)
  return (
    <motion.button
      type="button"
      className="soup-seat"
      aria-label={open ? `${INGREDIENT_NAMES[loved]}${S.seat}` : S.emptySeat}
      style={place(seatOf(species))}
      whileTap={{ scaleX: 1.14, scaleY: 0.82 }}
      transition={{ type: 'spring', stiffness: 420, damping: 9 }}
      onPointerDown={playHold}
    >
      {open && <IngredientArt id={loved} />}
    </motion.button>
  )
}

function Hearts() {
  return [0, 1, 2, 3, 4, 5, 6].map((i) => (
    <motion.span
      key={i}
      className="soup-heart soup-party"
      style={{ left: `${6 + i * 13}%` }}
      initial={{ y: 120, opacity: 0, scale: 0.4 }}
      animate={{ y: -190, opacity: [0, 1, 1, 0], scale: 1 }}
      transition={{ duration: 1.9, delay: 0.5 + (i % 4) * 0.22 }}
    >
      <IconArt icon={i % 2 ? 'heart' : 'sparkle'} />
    </motion.span>
  ))
}

interface ResidentProps {
  friend: FriendData
  /** The room is full: everybody dances once. */
  dances: boolean
  floor: RefObject<HTMLDivElement | null>
  touches: Touches
  onPlace: (x: number, y: number) => void
}

function Resident({ friend, dances, floor, touches, onPlace }: ResidentProps) {
  const { controls, dance, rejoice } = useJoy(friend.species)
  const latestDance = useRef(dance)
  useEffect(() => {
    if (!dances) return
    const timers = [0, 900].map((ms) => setTimeout(() => latestDance.current(), PARTY_AFTER_MS + ms))
    return () => timers.forEach(clearTimeout)
  }, [dances])
  const { x, y, handlers } = useCarry({
    touches,
    slack: SLACK,
    onHold: playHold,
    onTap: rejoice,
    onDrop: (_, moved) => {
      const size = floor.current?.getBoundingClientRect()
      if (!size?.width || !size.height) return false
      onPlace(friend.x + moved.x / size.width, friend.y + moved.y / size.height)
      return true
    },
  })
  return (
    <motion.button
      type="button"
      className="soup-resident"
      aria-label={SPECIES_NAMES[friend.species]}
      // Whoever stands lower is nearer.
      style={{ x, y, ...place(friend) }}
      whileTap={{ scale: 1.1, zIndex: 200 }}
      {...handlers}
    >
      <Friend friend={friend} controls={controls} />
    </motion.button>
  )
}

function RoomArt() {
  const { url, onError } = usePicture('castle')
  if (url) return <img src={url} alt="" draggable={false} onError={onError} />
  return (
    <svg viewBox="0 0 300 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <path d="M0 250h300v150H0z" fill="#fff" opacity={0.55} />
      {[70, 230].map((x) => (
        <g key={x} transform={`translate(${x} 70)`}>
          <path d="M-34 60V0a34 34 0 0 1 68 0v60z" fill="#bfe8ff" stroke="#fff" strokeWidth={8} />
          <path d="M0-34V60M-34 14H34" stroke="#fff" strokeWidth={5} />
          <circle cx={-12} cy={36} r={7} fill="#fff" />
          <circle cx={-3} cy={34} r={9} fill="#fff" />
        </g>
      ))}
      <path d="M0 0H300V14Q275 38 250 14 225 38 200 14 175 38 150 14 125 38 100 14 75 38 50 14 25 38 0 14z" fill="#ff9dc0" />
      <ellipse cx={150} cy={330} rx={120} ry={42} fill="#ffc9dd" opacity={0.7} />
      <ellipse cx={150} cy={330} rx={92} ry={30} fill="#fff" opacity={0.6} />
    </svg>
  )
}
