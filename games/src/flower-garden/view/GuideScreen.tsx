import { useState, type ReactNode } from 'react'
import { BigButton } from '../../shared/BigButton'
import { GUIDE_START, GUIDE_STEPS, GUIDE_TARGET } from '../rules/guide'
import { planMove } from '../rules/move'
import type { Direction } from '../rules/types'
import { PlayArea, type ShownTurn } from './PlayArea'
import { playTurnSounds } from './sounds'
import { S } from './strings'

/** The first-time lesson: three swipes on a fixed board, learned by doing them. */
export function GuideScreen({ above, onDone }: { above: ReactNode; onDone: () => void }) {
  const [step, setStep] = useState(0)
  const [cells, setCells] = useState(GUIDE_START)
  const [turn, setTurn] = useState<ShownTurn | null>(null)
  const done = step >= GUIDE_STEPS.length

  const swipe = (dir: Direction): boolean => {
    // Any other direction just shakes, so there is no way to get lost.
    if (done || dir !== GUIDE_STEPS[step].dir) return false
    const plan = planMove(cells, GUIDE_TARGET, dir)
    const adds = GUIDE_STEPS[step + 1]?.adds
    playTurnSounds(plan, GUIDE_TARGET, 1)
    setCells(plan.cells.map((piece, cell) => adds?.cell === cell ? adds.piece : piece))
    setTurn({ key: step, plan, enteredId: adds?.piece.id ?? null })
    setStep(step + 1)
    return true
  }

  return (
    <PlayArea
      cells={cells}
      target={GUIDE_TARGET}
      turn={turn}
      swipeEnabled={!done}
      onSwipe={swipe}
      hint={done ? null : GUIDE_STEPS[step].dir}
      above={above}
      below={
        <div className="talk">
          <p>{done ? S.guideDone : S.guide[step]}</p>
          {done && (
            <BigButton className="main" onClick={onDone}>
              {S.start}
            </BigButton>
          )}
        </div>
      }
    />
  )
}
