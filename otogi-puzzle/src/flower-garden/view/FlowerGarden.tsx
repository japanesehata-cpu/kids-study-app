import { useEffect, useRef, useState } from 'react'
import { random } from '../../shared/random'
import type { GameProps } from '../../shared/gameTypes'
import type { Direction, FieldId } from '../rules/types'
import { loadSave, writeSave } from '../state/save'
import { markGuideSeen, openField, rescuePieces, swipe, type Session } from '../state/session'
import { FieldsScreen } from './FieldsScreen'
import { GardenScreen } from './GardenScreen'
import type { ShownRescue, ShownTurn } from './PlayArea'
import { PlayScreen } from './PlayScreen'
import { playComplete, playDance, playGolden, playStart, playTurnSounds, playVisitor } from './sounds'
import './flower-garden.css'
import './sideways.css'

type View = 'play' | 'fields' | 'garden'

export default function FlowerGarden({ start, onHome }: GameProps) {
  const [view, setView] = useState<View>(start === 'garden' ? 'garden' : 'play')
  const [session, setSession] = useState<Session>(() => {
    const save = loadSave()
    return openField(save, save.lastField, random)
  })
  const [turn, setTurn] = useState<ShownTurn | null>(null)
  const [rescued, setRescued] = useState<ShownRescue | null>(null)
  // Counts the boards opened: each one is a new screen, even when the field stays the same.
  const [round, setRound] = useState(0)
  // Two swipes can arrive before React has drawn the first, so turns build on this and not
  // on the state of the last render.
  const latest = useRef(session)
  const turnKey = useRef(0)

  useEffect(() => writeSave(session.save), [session.save])
  useEffect(() => {
    if (start !== 'garden') playStart()
  }, [start])

  const update = (next: Session) => {
    latest.current = next
    setSession(next)
  }

  const open = (field: FieldId) => {
    setTurn(null)
    setRescued(null)
    setRound((n) => n + 1)
    update(openField(latest.current.save, field, random))
    setView('play')
    playStart()
  }

  const onSwipe = (dir: Direction): boolean => {
    const enteredId = latest.current.board.next.id
    const result = swipe(latest.current, dir, random)
    if (!result) return false
    const { plan, gilded, lap } = result.turn
    const { finished } = result.session
    update(result.session)
    setRescued(null)
    setTurn({ key: ++turnKey.current, plan, enteredId, gilded, lap })
    playTurnSounds(plan, result.session.board.target, result.session.board.bloomed)
    if (gilded.includes(true)) playGolden(lap)
    if (finished?.guest) playDance(finished.guest)
    else if (finished) playComplete()
    if (finished?.visitor != null) playVisitor()
    return true
  }

  const continueField = () => open(latest.current.save.lastField)

  if (view === 'fields') return <FieldsScreen save={session.save} onChoose={open} onHome={onHome} />
  if (view === 'garden') return <GardenScreen garden={session.save.garden} guests={session.save.metGuests} onHome={onHome} onPlay={continueField} />
  return (
    <PlayScreen
      key={round}
      session={session}
      turn={turn}
      rescued={rescued}
      onSwipe={onSwipe}
      onRescue={(chosen) => {
        const { cells } = latest.current.board
        const next = rescuePieces(latest.current, chosen)
        if (!next) return
        setTurn(null)
        setRescued({ leaving: chosen.map((cell) => ({ cell, piece: cells[cell]! })) })
        update(next)
      }}
      onGuideSeen={(guide) => update(markGuideSeen(latest.current, guide))}
      onNext={continueField}
      onHome={onHome}
      onFields={() => setView('fields')}
      onGarden={() => setView('garden')}
    />
  )
}
