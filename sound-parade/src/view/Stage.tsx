import { motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { BigButton } from '../lib/BigButton'
import { usePress } from '../lib/usePress'
import type { Place } from '../rules/company'
import { ConductorArt, type Pose } from './art'
import { IconArt } from './IconArt'
import { Petals } from './Petals'
import { Scenery } from './Scenery'
import { S } from './strings'

interface Props {
  place: Place
  /** One child for every place of the row. */
  children: ReactNode
  size: number
  rolling?: boolean
  pose: Pose
  cocoLabel: string
  onCoco: () => void
  /** Shows that touching her lets them play again. */
  listen?: boolean
  petals?: boolean
  onNext?: () => void
  /** Somebody new beside ココ. */
  guest?: ReactNode
}

/** The street with the row in front and ココ behind it. */
export function Stage({ place, children, size, rolling, pose, cocoLabel, onCoco, listen, petals = false, onNext, guest }: Props) {
  const coco = usePress(onCoco)
  return (
    <div className="stage">
      <Scenery place={place} rolling={rolling} />
      <button type="button" className="plain-button coco" aria-label={cocoLabel} {...coco}>
        <ConductorArt pose={pose} />
        {listen && (
          <span className="coco-play">
            <IconArt icon="note" />
          </span>
        )}
      </button>
      {guest}
      {onNext && (
        <motion.span className="next-place" initial={{ scale: 0 }} animate={{ scale: [0, 1.15, 1] }} transition={{ duration: 0.5 }}>
          <BigButton className="icon next" label={S.next} onClick={onNext}>
            <IconArt icon="arrow" />
          </BigButton>
        </motion.span>
      )}
      <div className="row" data-size={size}>
        {children}
      </div>
      {petals && <Petals />}
    </div>
  )
}
