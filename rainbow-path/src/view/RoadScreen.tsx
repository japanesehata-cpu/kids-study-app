import { useEffect, type CSSProperties } from 'react'
import { gatesOf, hintOf, rightRoads, starRoundsBefore, type Round, type Run } from '../rules/round'
import { GuideHand } from './GuideHand'
import { PictureArt } from './PictureArt'
import { PlayHeader } from './PlayHeader'
import { Runner } from './Runner'
import { StarBoard } from './StarBoard'
import { IconStar, StarRack } from './StarArt'
import { TurnBoard } from './TurnBoard'
import { Wish } from './Wish'
import { ABOVE, BELOW, middleOf, stagePlace, startSpot } from './geometry'
import { MANES, skyStyle } from './pictures'
import { playDraw, playFidget, playTurn, playWithdraw } from './sounds'
import { S } from './strings'
import { useHint } from './useHint'
import { useRun } from './useRun'

interface Props {
  round: Round
  /** Finished before this one. */
  rounds: number
  /** So many in a row were settled by the first run. */
  row: number
  onTurn: (cell: number) => void
  onDraw: (cell: number) => void
  /** Settles, and tells, what will come of it. */
  onLaunch: () => Run | null
  onArrive: () => void
  onHome: () => void
}

/** One round. Give it a new key for the next. */
export function RoadScreen({ round, rounds, row, onTurn, onDraw, onLaunch, onArrive, onHome }: Props) {
  const { running, start, stop } = useRun(round, { onArrive })
  const wanted = useHint(running === null, round.tries)
  const arriving = running?.run.arrived === true
  const gates = gatesOf(round)

  // The very first round, and the first with stars, show how it is done.
  const place = running ? null : hintOf(round)
  const firstEver = rounds === 0 && !running
  const firstStars = round.kind === 'stars' && starRoundsBefore(rounds) === 0 && round.road.length === 0 && !running
  const hint = wanted && !firstEver && !firstStars ? place : null
  useEffect(() => {
    if (hint !== null) playFidget()
  }, [hint])

  const guide = firstStars ? rightRoads(round)[0].slice(0, 2).map((cell) => middleOf(round, cell)) : firstEver ? [place === null ? { ...startSpot(gates[0].from), y: -0.4 } : middleOf(round, place)] : null

  const go = () => {
    if (running) return
    const run = onLaunch()
    if (run) start(run)
  }
  const change = (act: () => void) => {
    // It has as good as arrived: nothing can be changed any more.
    if (arriving) return
    if (running) stop()
    act()
  }
  const turn = (cell: number) =>
    change(() => {
      playTurn()
      onTurn(cell)
    })
  const draw = (cell: number) =>
    change(() => {
      if (round.kind !== 'stars') return
      const at = round.road.indexOf(cell)
      if (at < 0) playDraw(round.road.length + 1)
      else if (at < round.road.length - 1) playWithdraw()
      onDraw(cell)
    })

  const passed = running && running.phase !== 'back' ? running.passed : 0
  const judged = running?.phase === 'peek' && running.run.ways[0].reached
  return (
    <div className="screen road" data-kind={round.kind}>
      <span className="place" style={skyStyle} aria-hidden="true" />
      <PlayHeader onHome={onHome}>
        {row > 0 && <p className="row-sign"><i className="row-star"><IconStar /></i>{S.inARow(row)}</p>}
      </PlayHeader>
      <div className="stage-place">
        <div className="stage" style={{ '--cols': round.cols, '--rows': round.rows, '--high': round.rows + ABOVE + BELOW } as CSSProperties}>
          {gates.map(({ to }) => (
            <span key={to} className="castle" style={stagePlace(round, { x: to + 0.5, y: round.rows - 0.02 })}>
              <PictureArt name={running?.phase === 'enter' ? 'castle-open' : 'castle'} emoji="🏰" />
            </span>
          ))}
          {round.kind === 'stars' && <Wish target={round.target} running={running !== null} />}
          {round.kind === 'stars' && <StarRack target={round.target} sum={passed > 0 ? running!.run.sums[passed - 1] : 0} judged={judged} />}
          <div className="board-place" style={{ ...stagePlace(round, { x: 0, y: 0 }), height: `${(round.rows / (round.rows + ABOVE + BELOW)) * 100}%` }}>
            {round.kind === 'stars' ? <StarBoard round={round} hint={hint} passed={passed} onDraw={draw} /> : <TurnBoard round={round} hint={hint} onTurn={turn} />}
          </div>
          {gates.map((gate, i) => (
            <Runner key={gate.from} size={round} from={gate.from} mane={MANES[i]} way={running?.run.ways[i] ?? null} phase={running?.phase ?? null} index={i} onGo={go} />
          ))}
          {guide && <GuideHand size={round} spots={guide} />}
        </div>
      </div>
    </div>
  )
}
