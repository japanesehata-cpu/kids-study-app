import { motion } from 'framer-motion'
import { useRef, useState, type RefObject } from 'react'
import { BigButton } from '../lib/BigButton'
import { ROOM_SIZE, roomCount, type Friend as FriendData } from '../rules/friends'
import { Friend } from './Friend'
import { IconArt } from './IconArt'
import { usePicture } from './pictures'
import { PotArt } from './PotArt'
import { SoupHeader } from './SoupHeader'
import { playHold } from './sounds'
import { S, SPECIES_NAMES } from './strings'
import { useJoy } from './useJoy'
import { createTouches, useCarry, type Touches } from './useCarry'

interface Props {
  friends: FriendData[]
  onPlace: (index: number, x: number, y: number) => void
  onHome: () => void
  onKitchen: () => void
}

/** Less than elsewhere: friends are moved by small steps, too. */
const SLACK = 20

/** Turns the colours of the picture, in degrees, so that every room looks like another one. */
const HUES = [0, -60, 160, -130]

export function CastleScreen({ friends, onPlace, onHome, onKitchen }: Props) {
  const rooms = roomCount(friends)
  const [room, setRoom] = useState(rooms - 1)
  const floor = useRef<HTMLDivElement>(null)
  const [touches] = useState(createTouches)
  const first = room * ROOM_SIZE

  return (
    <div className="screen soup-castle">
      <SoupHeader onHome={onHome} />
      <div className="soup-room">
        <span className="soup-room-art" style={{ filter: `hue-rotate(${HUES[room % HUES.length]}deg)` }}>
          <RoomArt />
        </span>
        <div className="soup-floor" ref={floor}>
          {friends.slice(first, first + ROOM_SIZE).map((friend, i) => (
            <Resident key={first + i} friend={friend} floor={floor} touches={touches} onPlace={(x, y) => onPlace(first + i, x, y)} />
          ))}
        </div>
      </div>
      <div className="soup-castle-buttons">
        <BigButton className={`icon soup-arrow${room === 0 ? ' gone' : ''}`} label={S.previousRoom} onClick={() => setRoom(Math.max(0, room - 1))}>
          <IconArt icon="arrow" back />
        </BigButton>
        <BigButton className="soup-again" label={S.kitchen} onClick={onKitchen}>
          <PotArt pot={[]} stirred={0} />
        </BigButton>
        <BigButton className={`icon soup-arrow${room === rooms - 1 ? ' gone' : ''}`} label={S.nextRoom} onClick={() => setRoom(Math.min(rooms - 1, room + 1))}>
          <IconArt icon="arrow" />
        </BigButton>
      </div>
    </div>
  )
}

interface ResidentProps {
  friend: FriendData
  floor: RefObject<HTMLDivElement | null>
  touches: Touches
  onPlace: (x: number, y: number) => void
}

function Resident({ friend, floor, touches, onPlace }: ResidentProps) {
  const { controls, rejoice } = useJoy(friend.species)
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
      style={{ x, y, left: `${friend.x * 100}%`, top: `${friend.y * 100}%`, zIndex: Math.round(friend.y * 100) }}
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
