import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { setSong } from '../lib/bgm'
import { random } from '../lib/random'
import { SET } from '../rules/people'
import { loadSave, writeSave, type Save } from '../state/save'
import { add, begin, finishOwn, hasYellow, nextSet, pointsOf, take } from '../state/session'
import { Backdrop } from './Backdrop'
import { BallScene } from './BallScene'
import { ClosetScreen } from './ClosetScreen'
import { ColorBookScreen } from './ColorBookScreen'
import { Header } from './Header'
import { RoundScene } from './RoundScene'
import { ScoreBoard } from './ScoreBoard'
import { S } from './strings'
import './color-dress.css'

export type Screen = 'dress' | 'book' | 'closet'

export function ColorDress({ screen, onHome }: { screen: Screen; onHome: () => void }) {
  if (screen === 'book') return <ColorBookScreen onHome={onHome} />
  if (screen === 'closet') return <ClosetScreen onHome={onHome} />
  return <DressScreen onHome={onHome} />
}

function DressScreen({ onHome }: { onHome: () => void }) {
  const [save, setSave] = useState<Save>(() => begin(loadSave(), random))
  /** What is on the screen. The record is ahead of it while a guest is still being happy. */
  const [shown, setShown] = useState({ serial: 0, save })
  // Two touches can arrive before React has drawn the first, so changes build on this and not
  // on the state of the last render.
  const latest = useRef(save)

  useEffect(() => writeSave(save), [save])

  const update = (next: Save) => {
    latest.current = next
    setSave(next)
  }
  const goOn = () => {
    const next = begin(latest.current, random)
    update(next)
    setShown(({ serial }) => ({ serial: serial + 1, save: next }))
  }

  const { phase, dressed, round, guests } = shown.save
  const atBall = phase === 'ball'
  /** The points are counted before the dance begins. */
  const [dancing, setDancing] = useState(false)
  const isWorth = pointsOf(guests) > 0
  const points = pointsOf(save.guests)
  const waltz = atBall && (dancing || !isWorth)
  useEffect(() => {
    setSong(waltz ? 'ball' : 'workshop')
    return () => setSong('workshop')
  }, [waltz])

  return (
    <div className="screen dressing">
      <Backdrop name={atBall ? 'hall' : 'workshop'} />
      {/* Counted from the record: the mark lights up while she is still spinning. */}
      <Header onHome={onHome} done={atBall ? undefined : phase === 'order' ? save.dressed - Math.floor(dressed / SET) * SET : SET} />
      <div className="scenes">
        {/* Not initial={false}: the hearts inside the first scene would not fly either. */}
        <AnimatePresence>
          {round ? (
            <RoundScene
              key={shown.serial} round={round} yellow={hasYellow(shown.save)} teaching={dressed === 0} first={shown.serial === 0}
              onAdd={(part, drop) => {
                const step = add(latest.current, part, drop)
                if (step) update(step.save)
                return step
              }}
              onTake={(part, index) => {
                const next = take(latest.current, part, index)
                if (next) update(next)
                return next
              }}
              onFinishOwn={() => {
                const step = finishOwn(latest.current)
                if (step) update(step.save)
                return step
              }}
              onDone={goOn}
            />
          ) : (
            waltz && (
              <BallScene
                key={shown.serial} guests={guests} ball={Math.max(1, save.closet.length)} gift={dressed === SET}
                onNext={() => {
                  setDancing(false)
                  update(nextSet(latest.current))
                  goOn()
                }}
              />
            )
          )}
        </AnimatePresence>
        {/* Counted from the record too, while the dress is still being shown. */}
        {!atBall && points > 0 && (
          <motion.span key={points} className="score-sign" role="img" aria-label={`${points}${S.points}`} initial={{ scale: 1.35 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 320, damping: 11 }}>
            <b>{points}</b>
            <small>{S.points}</small>
          </motion.span>
        )}
        {atBall && !waltz && <ScoreBoard guests={guests.filter(({ wearer }) => wearer !== 'coco')} beaten={shown.save.beaten} onDone={() => setDancing(true)} />}
      </div>
    </div>
  )
}
