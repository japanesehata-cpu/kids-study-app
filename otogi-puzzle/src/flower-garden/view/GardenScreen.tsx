import { motion, useAnimationControls } from 'framer-motion'
import type { CSSProperties } from 'react'
import { BigButton } from '../../shared/BigButton'
import { visitorCount, type Garden } from '../rules/garden'
import { FlowerArt } from './FlowerArt'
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

export function GardenScreen({ garden, onHome, onPlay }: { garden: Garden; onHome: () => void; onPlay: () => void }) {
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
          <Visitor key={picture} index={i} name={S.visitors[i]} style={VISITOR_SPOTS[i]} />
        ))}
      </div>
      <BigButton className="main" onClick={onPlay}>
        {S.play}
      </BigButton>
    </div>
  )
}

function Visitor({ index, name, style }: { index: number; name: string; style: CSSProperties }) {
  const hop = useAnimationControls()
  return (
    <motion.button
      type="button"
      className="visitor"
      style={style}
      aria-label={name}
      animate={hop}
      onClick={() => {
        playPick()
        void hop.start({ y: [0, -34, 0, -16, 0], rotate: [0, -10, 10, -6, 0], transition: { duration: 0.8 } })
      }}
    >
      <VisitorArt index={index} />
    </motion.button>
  )
}
