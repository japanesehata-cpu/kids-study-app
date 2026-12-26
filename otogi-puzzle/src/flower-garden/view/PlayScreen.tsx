import { motion, useReducedMotion } from 'framer-motion'
import { useState, type ReactNode } from 'react'
import { BigButton } from '../../shared/BigButton'
import { statusOf } from '../rules/board'
import { RESCUE_PICKS, flowerGoal } from '../rules/fields'
import { canBloom, flowersOf } from '../rules/move'
import type { Direction, Twist } from '../rules/types'
import type { GuideId } from '../state/save'
import type { Session } from '../state/session'
import { Coco } from './Coco'
import { CocoArt } from './CocoArt'
import { FlowerArt } from './FlowerArt'
import { GuideScreen } from './GuideScreen'
import { ButterflyArt, GuideFairyArt, PieceArt } from './PieceArt'
import { PlayArea, type ShownRescue, type ShownTurn } from './PlayArea'
import { PlayHeader } from './PlayHeader'
import { S } from './strings'
import { DANCE_BEAT, playFlutter, playPick } from './sounds'
import { CarriedOff } from './TurnEffects'
import { useActive } from './useActive'
import { VisitorArt } from './VisitorArt'

/** While a flower opens no swipe counts, or a child swiping on and on would never see it. */
const OPENING_MS = 800
/** How long ココ goes on smiling when nothing else needs her. */
const GLAD_MS = 1400
const TAPPED_MS = 700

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
  const [taps, setTaps] = useState(0)
  const reducedMotion = useReducedMotion()
  const goal = flowerGoal(board.field)
  const status = statusOf(board)
  const bloomKey = turn && flowersOf(turn.plan) > 0 ? turn.key : null
  const opening = useActive(bloomKey, OPENING_MS)
  const glad = useActive(bloomKey, GLAD_MS)
  const tapped = useActive(taps || null, TAPPED_MS)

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

  const cue = status === 'playing' && !finished && !opening && canBloom(board.cells, board.target)
  const meetsCoco = cue && !meets && !save.seenGuides.includes('coco')
  const cheer = turn && (opening || (glad && !cue)) ? { key: turn.key, golden: turn.gilded?.includes(true) === true } : null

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
      swipeEnabled={status === 'playing' && !finished && !meets && !meetsCoco && !opening}
      onSwipe={onSwipe}
      onPick={status === 'rescue' ? pick : undefined}
      picked={picked}
      onTap={(touched) => {
        if (!touched.closest('.coco')) return
        playPick()
        setTaps(taps + 1)
      }}
      above={<PlayHeader target={board.target} bloomed={Math.min(board.bloomed, goal)} golden={board.golden} goal={goal} onHome={onHome} onFields={onFields} />}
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
            <Coco cue={cue} cheer={cheer} smiling={tapped} taps={taps} golden={board.golden.slice(0, goal).filter(Boolean).length} petals={board.target} />
            <span className="next-text">
              {S.next.map((part) => (
                <span key={part}>{part}</span>
              ))}
            </span>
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
      {meetsCoco && (
        <Meeting text={S.cocoGuide} onOk={() => onGuideSeen('coco')}>
          <div className="sum coco-sum">
            <CocoArt pose="cue" />
            <b>→</b>
            <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.7, type: 'spring' }}>
              <FlowerArt petals={board.target} golden />
            </motion.span>
          </div>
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
          className={`overlay${finished.dance ? ' dance' : ''}`}
          initial={{ opacity: 0, pointerEvents: 'none' }}
          animate={{ opacity: 1, transitionEnd: { pointerEvents: 'auto' } }}
          transition={{ delay: 1.1, duration: 0.3 }}
        >
          {!reducedMotion && <PetalRain golden={finished.dance} />}
          <div className="panel">
            <Dancers golden={finished.dance} still={reducedMotion === true} />
            <p className="big">{finished.dance ? S.dance : S.complete}</p>
            <div className="bouquet">
              {Array.from({ length: goal }, (_, i) => (
                <motion.span key={i} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 1.3 + i * 0.08, type: 'spring' }}>
                  <FlowerArt petals={board.target} golden={board.golden[i]} />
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

/** ルル and ココ, happy together; for the golden dance they take turns hopping, on the beat. */
function Dancers({ golden, still }: { golden: boolean; still: boolean }) {
  const dance = (side: 1 | -1) => {
    if (!golden) return { animate: { rotate: [-6 * side, 6 * side, -6 * side], y: [0, -8, 0] }, transition: { duration: 1.1, repeat: Infinity } }
    const turnAround = still ? {} : { rotateY: [0, 0, 0, 0, 360] }
    return {
      animate: { y: [0, -16, 0, -16, 0], rotate: [0, 9 * side, 0, -9 * side, 0], x: [0, 6 * side, 0, 6 * side, 0], ...turnAround },
      transition: { duration: DANCE_BEAT * 4, repeat: Infinity, delay: side === 1 ? 0 : DANCE_BEAT / 2 },
    }
  }
  return (
    <div className="dancers">
      <motion.div className="dancer" {...dance(1)}>
        <GuideFairyArt />
      </motion.div>
      <motion.div className="dancer coco-dancer" {...dance(-1)}>
        <CocoArt pose="joy" />
      </motion.div>
    </div>
  )
}

/** Petals falling over the whole screen, behind the panel; golden ones with stars among them. */
function PetalRain({ golden }: { golden: boolean }) {
  return (
    <div className={`rain${golden ? ' golden' : ''}`} aria-hidden="true">
      {Array.from({ length: 26 }, (_, i) => (
        <motion.span
          key={i}
          className={golden && i % 2 ? 'star' : `petal c${i % 4}`}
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
