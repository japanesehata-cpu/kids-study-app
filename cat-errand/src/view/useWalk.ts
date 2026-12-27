import { useEffect, useRef, useState } from 'react'
import type { Run } from '../rules/round'
import { playBump, playFlight, playGive, playHop, playLeap, playSplash, playSwirl, playTake, playTeeter, playWonder } from './sounds'
import { sayNumber } from './voice'

export const HOP_MS = 430
export const LEAP_MS = 680
/** Between two cards, so that the count of the next begins anew. */
export const CARD_MS = 200
export const STOP_MS = 1700
export const BACK_MS = 380
export const GIVE_MS = 2000
export const FLIGHT_MS = 2700

/** walk → stop → back, or walk → give (→ flight). */
export type Phase = 'walk' | 'stop' | 'back' | 'give' | 'flight'
export interface Walking {
  run: Run
  phase: Phase
  /** The step it is taking, or has taken last. */
  at: number
  /** The cells whose things it carries. */
  taken: number[]
}

const NOISES = { pond: playSplash, rock: playBump, edge: playTeeter, lost: playWonder, missing: playWonder, passed: playWonder }

/** Plays what is already settled, step by step. */
export function useWalk({ onArrive, onReturn }: { onArrive: () => void; onReturn: (run: Run) => void }) {
  const [walking, setWalking] = useState<Walking | null>(null)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const done = useRef({ onArrive, onReturn })
  useEffect(() => {
    done.current = { onArrive, onReturn }
  })
  const clear = () => {
    timers.current.forEach(clearTimeout)
    timers.current = []
  }
  useEffect(() => clear, [])

  const start = (run: Run) => {
    clear()
    const at = (ms: number, act: () => void) => timers.current.push(setTimeout(act, ms))
    const change = (next: Partial<Walking>) => setWalking((now) => now && { ...now, ...next })
    let now = 0
    run.steps.forEach((step, i) => {
      if (i > 0 && step.count === 1) now += CARD_MS
      const [begin, length] = [now, step.jump ? LEAP_MS : HOP_MS]
      const act = () => {
        if (i === 0) setWalking({ run, phase: 'walk', at: 0, taken: [] })
        else change({ at: i })
        if (step.jump) return playLeap()
        playHop(step.count)
        sayNumber(step.count)
      }
      if (i === 0) act()
      else at(begin, act)
      if (step.takes) {
        at(begin + length * 0.85, () => {
          setWalking((w) => w && { ...w, taken: [...w.taken, step.to!] })
          playTake()
        })
      }
      now += length
    })
    if (run.end !== 'arrived') {
      const noise = NOISES[run.end]
      at(now, () => {
        change({ phase: 'stop' })
        noise()
      })
      at(now + STOP_MS, () => {
        change({ phase: 'back' })
        playSwirl()
      })
      at(now + STOP_MS + BACK_MS, () => {
        setWalking(null)
        done.current.onReturn(run)
      })
      return
    }
    at(now, () => {
      change({ phase: 'give' })
      playGive()
    })
    now += GIVE_MS
    if (run.first) {
      at(now, () => {
        change({ phase: 'flight' })
        playFlight()
      })
      now += FLIGHT_MS
    }
    at(now, () => done.current.onArrive())
  }

  /** Straight back to the start, to put the row right. */
  const stop = () => {
    clear()
    setWalking(null)
  }
  return { walking, start, stop }
}
