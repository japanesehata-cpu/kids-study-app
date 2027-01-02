import { useState } from 'react'
import { residentCount } from '../rules/residents'
import { loadSave } from '../state/save'
import { CocoArt } from './CocoArt'
import { GuideFairyArt } from './PieceArt'
import { ResidentArt } from './ResidentArt'
import './home-cast.css'

/** How many of the residents come along to the front door. */
const WITH_THEM = 2

/** Waiting for the child on the meadow: ココ, ルル and whoever moved in last. */
export function HomeCast() {
  const [count] = useState(() => residentCount(loadSave().points))
  const residents = Array.from({ length: Math.min(count, WITH_THEM) }, (_, i) => count - 1 - i)
  return (
    <span className="cast">
      <span className="cast-one cast-lulu">
        <GuideFairyArt />
      </span>
      <span className="cast-one cast-coco">
        <CocoArt pose="joy" />
      </span>
      {residents.map((index, i) => (
        <span key={index} className={`cast-one cast-friend${i}`}>
          <ResidentArt index={index} />
        </span>
      ))}
    </span>
  )
}
