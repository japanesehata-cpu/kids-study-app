import { useEffect, useState } from 'react'
import { BigButton } from '../lib/BigButton'
import type { Friend } from '../rules/friends'
import { COVERS } from '../rules/rounds'
import { PrincessArt } from './art'
import { Confetti } from './Confetti'
import { GuideHand } from './GuideHand'
import { HidingPlace } from './HidingPlace'
import { SPOTS } from './hiding'
import { IconArt } from './IconArt'
import { playDone, playHide, playPop } from './sounds'
import { S } from './strings'
import { useDelay } from './useDelay'
import { useIdleHint } from './useIdleHint'
import { callOf, say } from './voice'

/** As in RoundScene. */
const ANSWER_AFTER_MS = 2750
const COUNT_MS = 5000
const HINT_MS = 4000

/** ばあ！ Everybody hides once more, and every touch is right. */
export function FinaleScene({ party, games, onNext }: { party: Friend[]; games: number; onNext: () => void }) {
  const [hidden, setHidden] = useState(false)
  const [out, setOut] = useState<Friend[]>([])
  const first = party[0]
  const everybody = out.length === party.length
  const cheering = useDelay(everybody, 700)
  const canGoOn = useDelay(everybody, 2600)
  const idle = useIdleHint(`${hidden}-${out.length}`, HINT_MS, HINT_MS) && hidden && !everybody

  useEffect(() => {
    const timers = [
      setTimeout(playHide, 200),
      setTimeout(() => say('ready'), 150),
      setTimeout(() => say(callOf(first, 'hidden')), ANSWER_AFTER_MS),
      setTimeout(() => setHidden(true), COUNT_MS),
    ]
    return () => timers.forEach(clearTimeout)
  }, [first])
  useEffect(() => {
    if (cheering) playDone()
  }, [cheering])

  const next = party.find((f) => !out.includes(f))
  return (
    <>
      <div className="scene finale" data-places={5} data-phase={hidden ? 'seek' : 'count'} data-out={out.length}>
        {party.map((friend, i) => (
          <HidingPlace
            key={friend} friend={friend} cover={COVERS[(games + i) % COVERS.length]} spot={SPOTS[5][i]} shown={hidden ? 1 : 0}
            out={out.includes(friend)} rustles={0}
            onTouch={() => {
              if (!hidden || out.includes(friend)) return
              playPop(out.length, friend)
              say(callOf(friend, 'boo'))
              setOut([...out, friend])
            }}
          >
            <span data-hider={friend} className="hider-mark" />
          </HidingPlace>
        ))}
        {cheering && <Confetti delay={0} />}
      </div>
      <div className="panel-row">
        <span className="seeker">
          <PrincessArt mood={everybody ? 'joy' : hidden ? 'calm' : 'count'} />
        </span>
        <div className={`bubble done${everybody ? '' : ' gone'}`}>
          <BigButton className={`icon next${canGoOn ? '' : ' gone'}`} label={S.next} onClick={onNext}>
            <IconArt icon="arrow" />
          </BigButton>
        </div>
      </div>
      {idle && next && <GuideHand key={next} at={`[data-hider="${next}"]`} />}
    </>
  )
}
