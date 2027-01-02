import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { BigButton } from '../lib/BigButton'
import { usePress } from '../lib/usePress'
import { SNACK_OF, isSpecial, lovesSnack, type Friend } from '../rules/friends'
import { isByPlace, type Round, type Tint } from '../rules/rounds'
import { PrincessArt, SnackArt } from './art'
import { FriendArt } from './FriendArt'
import { GuideHand } from './GuideHand'
import { HidingPlace } from './HidingPlace'
import { SPOTS, type Shown } from './hiding'
import { IconArt } from './IconArt'
import { Petals } from './Petals'
import { ShadowPlace } from './ShadowPlace'
import { playCry, playFound, playHide, playPeek, playRustle, playWonder } from './sounds'
import { FRIEND_NAMES, S } from './strings'
import { useDelay } from './useDelay'
import { useIdleHint } from './useIdleHint'
import { callOf, say } from './voice'

/** docs/functional-design.md 3.2「始まり方」 */
const MEET_MS = 3000
/** As long as the calls: ready lasts 2.5 s, hidden 2.4 s without its echo. */
const ANSWER_AFTER_MS = 2750
const LONG_COUNT_MS = 5000
const SHORT_COUNT_MS = 2150
const NEXT_AFTER_MS = 1700
const BOO_MS = 1100
const FIRST_HINT_MS = 1800
const HINT_MS = 6000

interface Props {
  round: Round
  /** Begins a game: ココ calls もういいかい. */
  opening: boolean
  /** Nobody has ever been found: the hand shows how to choose. */
  teaching: boolean
  /** The friend is out; `atOnce` when the first clue was enough. */
  found: { atOnce: boolean } | null
  onGuess: (friend: Friend) => boolean
  onNext: () => void
}

export function RoundScene({ round, opening, teaching, found, onGuess, onNext }: Props) {
  const { kind, target, friends, covers, part, tint, step } = round
  const byPlace = isByPlace(kind)
  const [phase, setPhase] = useState<'meet' | 'count' | 'seek'>(kind === 'remember' ? 'meet' : 'count')
  const [rustles, setRustles] = useState<number[]>(() => covers.map(() => 0))
  const [boo, setBoo] = useState<number | null>(null)
  const [refused, setRefused] = useState<{ friend: Friend; times: number } | null>(null)
  const seeking = phase === 'seek' && !found
  const canGoOn = useDelay(found !== null, NEXT_AFTER_MS)
  const idle = useIdleHint(`${phase}-${step}`, teaching && step === 0 ? FIRST_HINT_MS : HINT_MS, HINT_MS) && seeking

  useEffect(() => {
    if (phase === 'seek') return
    if (phase === 'meet') {
      const timer = setTimeout(() => setPhase('count'), MEET_MS)
      return () => clearTimeout(timer)
    }
    const length = opening ? LONG_COUNT_MS : SHORT_COUNT_MS
    const timers = [
      ...(opening ? [setTimeout(() => say('ready'), 150)] : []),
      setTimeout(() => say(callOf(target, 'hidden')), opening ? ANSWER_AFTER_MS : 50),
      setTimeout(playHide, 200),
      setTimeout(() => {
        setPhase('seek')
        playPeek()
      }, length),
    ]
    return () => timers.forEach(clearTimeout)
  }, [phase, opening, target])

  useEffect(() => {
    if (phase !== 'seek') return
    const timer = setTimeout(() => (byPlace ? say(target, 'where') : say('who')), 350)
    return () => clearTimeout(timer)
  }, [phase, byPlace, target])

  useEffect(() => {
    if (boo === null) return
    const timer = setTimeout(() => setBoo(null), BOO_MS)
    return () => clearTimeout(timer)
  }, [boo])

  const rustle = (index: number) => setRustles((all) => all.map((n, i) => (i === index ? n + 1 : n)))
  const answer = (friend: Friend, index: number) => {
    if (onGuess(friend)) {
      playFound(target, step === 0)
      say('found', target)
      return
    }
    rustle(index)
    playWonder()
    if (byPlace) {
      setBoo(index)
      playCry(friend)
    } else {
      setRefused((last) => ({ friend, times: (last?.times ?? 0) + 1 }))
    }
  }
  const touchPlace = (index: number) => {
    if (!seeking) return
    if (byPlace) {
      // Whoever has just shown its face is still drawing it back.
      if (boo !== index) answer(friends[index], index)
      return
    }
    rustle(index)
    playRustle()
    playCry(target, 0.3)
  }

  const shownOf = (index: number): Shown => {
    if (phase !== 'seek') return 0
    if (boo === index) return 3
    return (kind === 'who' || kind === 'where' ? step + 1 : step) as Shown
  }
  const hidden = byPlace ? friends : [target]
  const spots = SPOTS[hidden.length]
  const snack = kind === 'snack' && lovesSnack(target) ? SNACK_OF[target] : null
  return (
    <>
      <div className="scene" data-kind={kind} data-places={hidden.length} data-phase={phase} data-step={step} data-found={found !== null}>
        {hidden.map((friend, i) =>
          kind === 'shadow' ? (
            <ShadowPlace key={friend} friend={friend} tint={tint} spot={spots[i]} step={step} empty={phase !== 'seek'} out={found !== null} rustles={rustles[i]} onTouch={() => touchPlace(i)} />
          ) : (
            <HidingPlace
              key={friend} friend={friend} cover={covers[i]} spot={spots[i]} tint={tint} part={part} shown={shownOf(i)}
              out={phase === 'meet' || (found !== null && friend === target)} rustles={rustles[i]} onTouch={() => touchPlace(i)}
            >
              {snack && !found && (
                <motion.span className="snack" initial={{ y: -30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 14 }}>
                  <SnackArt snack={snack} />
                </motion.span>
              )}
            </HidingPlace>
          ),
        )}
        {found && <Petals many={found.atOnce} spot={spots[hidden.indexOf(target)]} />}
      </div>

      <div className="panel-row">
        <span className="seeker">
          <PrincessArt mood={found ? 'joy' : phase === 'count' ? 'count' : 'calm'} />
        </span>
        <div className={`bubble${found ? ' done' : ''}`}>
          {found ? (
            <BigButton className={`icon next${canGoOn ? '' : ' gone'}`} label={S.next} onClick={onNext}>
              <IconArt icon="arrow" />
            </BigButton>
          ) : phase !== 'seek' ? null : byPlace ? (
            <motion.button
              type="button" className="plain-button wanted" data-guide="wanted" aria-label={S.wanted(FRIEND_NAMES[target])}
              initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 16 }}
              onClick={() => say(target, 'where')}
            >
              <FriendArt friend={target} tint={isSpecial(target) ? null : tint} />
            </motion.button>
          ) : (
            friends.map((friend) => (
              <Card key={friend} friend={friend} tint={tint} answer={friend === target} refusals={refused?.friend === friend ? refused.times : 0} onPress={() => answer(friend, 0)} />
            ))
          )}
        </div>
      </div>
      {idle && <GuideHand key={step} at={teaching && step === 0 ? '[data-answer="true"]' : byPlace ? '[data-guide="wanted"]' : '[data-guide="place"]'} />}
    </>
  )
}

/** Shakes its head when somebody else is hiding there. */
function Card({ friend, tint, answer, refusals, onPress }: { friend: Friend; tint: Tint | null; answer: boolean; refusals: number; onPress: () => void }) {
  const press = usePress(onPress)
  return (
    <button type="button" className="plain-button card" aria-label={FRIEND_NAMES[friend]} data-answer={answer} {...press}>
      <motion.span key={refusals} className="card-body" animate={refusals > 0 ? { x: [0, -8, 8, -6, 6, 0] } : {}} transition={{ duration: 0.5 }}>
        <FriendArt friend={friend} tint={tint} />
      </motion.span>
    </button>
  )
}
