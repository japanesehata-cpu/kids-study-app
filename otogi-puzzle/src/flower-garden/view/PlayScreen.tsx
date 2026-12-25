import { motion, useReducedMotion } from 'framer-motion'
import { useState, type ReactNode } from 'react'
import { BigButton } from '../../shared/BigButton'
import { statusOf } from '../rules/board'
import { RESCUE_PICKS, flowerGoal } from '../rules/fields'
import type { Direction, Twist } from '../rules/types'
import type { GuideId } from '../state/save'
import type { Session } from '../state/session'
import { FlowerArt } from './FlowerArt'
import { GuideScreen } from './GuideScreen'
import { ButterflyArt, GuideFairyArt, PieceArt } from './PieceArt'
import { PlayArea, type ShownRescue, type ShownTurn } from './PlayArea'
import { PlayHeader } from './PlayHeader'
import { S } from './strings'
import { playFlutter, playPick } from './sounds'
import { CarriedOff } from './TurnEffects'
import { VisitorArt } from './VisitorArt'

interface Props {
  session: Session
  turn: ShownTurn | null
  rescued: ShownRescue | null
  onSwipe: (dir: Direction) => boolean
  onRescue: (chosen: number[]) => void
  onGuideSeen: (guide: GuideId) => void
  onNext: () => void
  onHome: () => void
  onFields: () => void
  onGarden: () => void
}

export function PlayScreen({ session, turn, rescued, onSwipe, onRescue, onGuideSeen, onNext, onHome, onFields, onGarden }: Props) {
  const { board, save, finished } = session
  const [picked, setPicked] = useState<number[]>([])
  const reducedMotion = useReducedMotion()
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

  const meets =
    status === 'playing' && !finished
      ? board.twists.find((twist) => !save.seenGuides.includes(twist) && [...board.cells, board.next].some((p) => p?.kind === twist))
      : undefined

  const meetsButterfly = status === 'rescue' && !save.seenGuides.includes('butterfly')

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
      rescued={rescued}
      swipeEnabled={status === 'playing' && !finished && !meets}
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
      {meets && (
        <Meeting key={meets} text={S.twistGuides[meets]} onOk={() => onGuideSeen(meets)}>
          <TwistExample twist={meets} target={board.target} />
        </Meeting>
      )}
      {meetsButterfly && (
        <Meeting text={S.butterflyGuide} onOk={() => onGuideSeen('butterfly')}>
          <div className="walk">
            <span className="cell" />
            <span className="cell" />
            <CarriedOff piece={{ kind: 'fairy', value: 4 }} x={0} y={0} unit={WALK_UNIT} side={-1} delay={0.8} />
            <CarriedOff piece={{ kind: 'fairy', value: 8 }} x={WALK_UNIT} y={0} unit={WALK_UNIT} side={1} delay={0.8} />
          </div>
        </Meeting>
      )}
      {finished && (
        // Waits for the last flower to open before covering the board. Until it can be seen it
        // must not be touched either: a child still swiping would skip the whole celebration.
        <motion.div
          className="overlay"
          initial={{ opacity: 0, pointerEvents: 'none' }}
          animate={{ opacity: 1, transitionEnd: { pointerEvents: 'auto' } }}
          transition={{ delay: 1.1, duration: 0.3 }}
        >
          {!reducedMotion && <PetalRain />}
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

const TWIST_SUMS: Record<Exclude<Twist, 'sleeper'>, { with: number; from: number; to: number }> = {
  caterpillar: { with: 3, from: 8, to: 5 },
  rainbow: { with: 2, from: 4, to: 8 },
}

/** What happens when a fairy meets the newcomer, or a flower opens next to it. */
function TwistExample({ twist, target }: { twist: Twist; target: number }) {
  const sum = twist === 'sleeper' ? null : TWIST_SUMS[twist]
  const fairyOrFlower = (petals: number | undefined) => (petals ? <PieceArt piece={{ kind: 'fairy', value: petals }} /> : <FlowerArt petals={target} />)
  return (
    <div className="sum">
      {fairyOrFlower(sum?.from)}
      <PieceArt piece={{ kind: twist, value: sum?.with ?? 1 }} />
      <b>→</b>
      <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.7, type: 'spring' }}>
        {fairyOrFlower(sum?.to)}
      </motion.span>
    </div>
  )
}

/** Pixels per cell in the butterflies' introduction; the same as `.walk` in the stylesheet. */
const WALK_UNIT = 84

/** Introduces someone the child sees for the first time. */
function Meeting({ text, onOk, children }: { text: string; onOk: () => void; children: ReactNode }) {
  return (
    <div className="overlay">
      <motion.div className="panel" initial={{ scale: 0.7 }} animate={{ scale: 1 }}>
        <p>{text}</p>
        {children}
        <BigButton className="main" onClick={onOk}>
          {S.ok}
        </BigButton>
      </motion.div>
    </div>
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
