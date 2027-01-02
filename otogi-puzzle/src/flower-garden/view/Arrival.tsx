import { motion, useReducedMotion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { BigButton } from '../../shared/BigButton'
import { PLACES, RESIDENTS, placeOf, residentsOf } from '../rules/residents'
import { pictureSrc } from './pictures'
import { ResidentArt } from './ResidentArt'
import { playCue, playMovedIn } from './sounds'
import { S } from './strings'

/** For looking at the shadow once more, before it turns out to be somebody. */
const GUESS_MS = 1100

/** Somebody moves in: the one thing children wait for, so it has a moment of its own, in the
 * place where the newcomer is going to live. The child says "welcome". */
export function Arrival({ index, onWelcome }: { index: number; onWelcome: () => void }) {
  const [here, setHere] = useState(false)
  const reducedMotion = useReducedMotion()
  const place = placeOf(index)
  const opens = place > 0 && residentsOf(place)[0] === index

  useEffect(() => {
    playCue()
    const timer = setTimeout(() => {
      setHere(true)
      playMovedIn()
    }, GUESS_MS)
    return () => clearTimeout(timer)
  }, [])

  return (
    <motion.div className={`overlay arrival ${PLACES[place]}`} style={{ backgroundImage: `url(${pictureSrc(PLACES[place])})` }} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <p className="arrival-words">
        {here && (
          <motion.span initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 14 }}>
            <strong>{S.residents[RESIDENTS[index]]}が</strong>
            {S.movedIn}
            {opens && <small>{S.opens(S.places[PLACES[place]])}</small>}
          </motion.span>
        )}
      </p>
      <div className="arrival-stage">
        {here && !reducedMotion && <span className="rays" />}
        {here && !reducedMotion && (
          <div className="arrival-burst" aria-hidden="true">
            {Array.from({ length: 16 }, (_, i) => {
              const angle = (i / 16) * Math.PI * 2
              return (
                <motion.span key={i} className={i % 2 ? 'star' : `petal c${i % 4}`} initial={{ x: 0, y: 0, scale: 0 }} animate={{ x: Math.cos(angle) * 190, y: Math.sin(angle) * 190, scale: [0, 1.7, 1], rotate: 200, opacity: [1, 1, 0] }} transition={{ duration: 1.1, ease: 'easeOut' }} />
              )
            })}
          </div>
        )}
        <motion.div
          className="arrival-one"
          initial={{ x: reducedMotion ? 0 : '60vw' }}
          animate={here ? { x: 0, scale: [1, 1.25, 1], y: [0, -46, 0, -18, 0], rotate: [0, -7, 7, -3, 0] } : { x: 0, y: [0, -14, 0, -14, 0], rotate: [0, -4, 4, -4, 0] }}
          transition={{ duration: here ? 0.9 : 0.8, ease: 'easeOut' }}
        >
          <ResidentArt index={index} shadow={!here} />
        </motion.div>
      </div>
      <motion.div initial={false} animate={here ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.7 }} transition={{ delay: here ? 0.7 : 0 }} style={{ pointerEvents: here ? 'auto' : 'none' }}>
        <BigButton className="main" onClick={onWelcome}>
          {S.welcome}
        </BigButton>
      </motion.div>
    </motion.div>
  )
}
