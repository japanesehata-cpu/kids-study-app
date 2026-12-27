import { useEffect, useRef, useState } from 'react'
import type { Member } from '../rules/members'
import { EIGHTH_SECONDS, scoreOf, type Playing } from '../rules/score'
import { playNotes } from './instruments'

/** Room for the first hop to be drawn before the first note. */
const LEAD_SECONDS = 0.12

export interface Moment {
  /** Whose turn it is; `null` between the pieces; 'all' at the last chord. */
  place: number | 'all' | null
  /** How many turns of this piece came before. */
  turn: number
  /** New at every turn, so that the same place can hop twice. */
  serial: number
}

const SILENCE: Moment = { place: null, turn: 0, serial: 0 }

/** Plays a row and tells the screen whose turn it is. Whether there is any sound or not, the
 * turns take the same time. */
export function usePerformance() {
  const [moment, setMoment] = useState<Moment>(SILENCE)
  const [playing, setPlaying] = useState(false)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const silence = useRef(() => {})

  const stop = () => {
    for (const timer of timers.current) clearTimeout(timer)
    timers.current = []
    silence.current()
    silence.current = () => {}
    setPlaying(false)
    setMoment((m) => ({ ...m, place: null }))
  }

  const play = (row: (Member | null)[], how: Playing = {}, onEnd?: () => void) => {
    stop()
    const score = scoreOf(row, how)
    silence.current = playNotes(score.notes, LEAD_SECONDS)
    setPlaying(true)
    const later = (eighths: number, act: () => void) => {
      timers.current.push(setTimeout(act, (eighths * EIGHTH_SECONDS + LEAD_SECONDS) * 1000))
    }
    const show = (place: Moment['place'], turn: number) => setMoment((m) => ({ place, turn, serial: m.serial + 1 }))
    score.turns.forEach(({ at, place }, turn) => later(at, () => show(place, turn)))
    if (score.ending !== null) later(score.ending, () => show('all', score.turns.length))
    later(score.length, () => {
      // Not stop(): the last notes may still be fading.
      timers.current = []
      setPlaying(false)
      setMoment((m) => ({ ...m, place: null }))
      onEnd?.()
    })
  }

  // Nobody listens to a parade that goes on in a pocket.
  useEffect(() => {
    const hush = () => {
      if (document.hidden) silence.current()
    }
    document.addEventListener('visibilitychange', hush)
    return () => {
      document.removeEventListener('visibilitychange', hush)
      for (const timer of timers.current) clearTimeout(timer)
      silence.current()
    }
  }, [])

  return { moment, playing, play, stop }
}
