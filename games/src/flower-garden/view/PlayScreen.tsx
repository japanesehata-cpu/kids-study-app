import { motion } from 'framer-motion'
import { useState } from 'react'
import { BigButton } from '../../shared/BigButton'
import { statusOf } from '../rules/board'
import { RESCUE_PICKS, flowerGoal } from '../rules/fields'
import type { Direction } from '../rules/types'
import type { Session } from '../state/session'
import { FlowerArt } from './FlowerArt'
import { GuideScreen } from './GuideScreen'
import { ButterflyArt, GuideFairyArt, PieceArt } from './PieceArt'
import { PlayArea, type ShownTurn } from './PlayArea'
import { PlayHeader } from './PlayHeader'
import { S } from './strings'
import { playFlutter, playPick } from './sounds'
import { VisitorArt } from './VisitorArt'

interface Props {
  session: Session
  turn: ShownTurn | null
  onSwipe: (dir: Direction) => boolean
  onRescue: (chosen: number[]) => void
  onGuideSeen: (guide: 'basic' | 'caterpillar') => void
  onNext: () => void
  onHome: () => void
  onFields: () => void
  onGarden: () => void
}

export function PlayScreen({ session, turn, onSwipe, onRescue, onGuideSeen, onNext, onHome, onFields, onGarden }: Props) {
  const { board, save, finished } = session
  const [picked, setPicked] = useState<number[]>([])
  const goal = flowerGoal(board.field)
  const status = statusOf(board)

  if (board.field === 'first' && !save.seenGuides.includes('basic')) {
    return (
      <GuideScreen
        above={<PlayHeader target={board.target} bloomed={0} goal={goal} onHome={onHome} onFields={onFields} />}
        onDone={() => onGuideSeen('basic')}
      />
    )
  }

  const meetsCaterpillar =
    status === 'playing' &&
    !save.seenGuides.includes('caterpillar') &&
    [...board.cells, board.next].some((p) => p?.kind === 'caterpillar')

  const pick = (cell: number) => {
    playPick()
    const next = picked.includes(cell) ? picked.filter((c) => c !== cell) : [...picked, cell]
    if (next.length < RESCUE_PICKS) {
      setPicked(next)
      return
    }
    setPicked([])
    playFlutter()
    onRescue(next)
  }

  return (
    <PlayArea
      cells={board.cells}
      target={board.target}
      turn={turn}
      swipeEnabled={status === 'playing' && !finished && !meetsCaterpillar}
      onSwipe={onSwipe}
      onPick={status === 'rescue' ? pick : undefined}
      picked={picked}
      above={<PlayHeader target={board.target} bloomed={Math.min(board.bloomed, goal)} goal={goal} onHome={onHome} onFields={onFields} />}
      below={
        status === 'rescue' ? (
          <div className="talk rescue" role="status">
            <Butterfly />
            <p>
              {S.rescue}
              <small>{S.rescueCount(RESCUE_PICKS - picked.length)}</small>
            </p>
            <Butterfly late />
          </div>
        ) : (
          <div className="next">
            <span>{S.next}</span>
            <motion.span key={board.next.id} className="next-piece" initial={{ scale: 0.4 }} animate={{ scale: 1 }}>
              <PieceArt piece={board.next} />
            </motion.span>
          </div>
        )
      }
    >
      {meetsCaterpillar && (
        <div className="overlay">
          <motion.div className="panel" initial={{ scale: 0.7 }} animate={{ scale: 1 }}>
            <p>{S.caterpillarGuide}</p>
            <div className="sum">
              <PieceArt piece={{ kind: 'fairy', value: 8 }} />
              <PieceArt piece={{ kind: 'caterpillar', value: 3 }} />
              <b>→</b>
              <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.7, type: 'spring' }}>
                <PieceArt piece={{ kind: 'fairy', value: 5 }} />
              </motion.span>
            </div>
            <BigButton className="main" onClick={() => onGuideSeen('caterpillar')}>
              {S.ok}
            </BigButton>
          </motion.div>
        </div>
      )}
      {finished && (
        // Waits for the last flower to open before covering the board.
        <motion.div className="overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.1, duration: 0.3 }}>
          <PetalRain />
          <div className="panel">
            <motion.div className="dancer" animate={{ rotate: [-6, 6, -6], y: [0, -8, 0] }} transition={{ duration: 1.1, repeat: Infinity }}>
              <GuideFairyArt />
            </motion.div>
            <p className="big">{S.complete}</p>
            <div className="bouquet">
              {Array.from({ length: goal }, (_, i) => (
                <motion.span key={i} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 1.3 + i * 0.08, type: 'spring' }}>
                  <FlowerArt petals={board.target} />
                </motion.span>
              ))}
            </div>
            {finished.visitor !== null && (
              <motion.p className="visitor-news" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 2, type: 'spring' }}>
                <span>
                  <VisitorArt index={finished.visitor} />
                </span>
                {S.visitor}
              </motion.p>
            )}
            <BigButton className="main" onClick={onNext}>
              {S.goOn}
            </BigButton>
            <BigButton onClick={onGarden}>{S.seeGarden}</BigButton>
          </div>
        </motion.div>
      )}
    </PlayArea>
  )
}

/** Petals falling over the whole screen, behind the panel. */
function PetalRain() {
  return (
    <div className="rain" aria-hidden="true">
      {Array.from({ length: 26 }, (_, i) => (
        <motion.span
          key={i}
          className={`petal c${i % 4}`}
          style={{ left: `${(i * 37) % 100}%` }}
          initial={{ y: '-10dvh', rotate: i * 40, opacity: 1 }}
          animate={{ y: '108dvh', x: [0, i % 2 ? 26 : -26, 0], rotate: i * 40 + 360 }}
          transition={{ duration: 3 + (i % 5) * 0.5, delay: (i % 9) * 0.35, repeat: 2, ease: 'linear' }}
        />
      ))}
    </div>
  )
}

function Butterfly({ late = false }: { late?: boolean }) {
  return (
    <motion.span className="butterfly" animate={{ y: [0, -8, 0], rotate: [-8, 8, -8] }} transition={{ duration: 1.2, repeat: Infinity, delay: late ? 0.4 : 0 }}>
      <ButterflyArt />
    </motion.span>
  )
}
