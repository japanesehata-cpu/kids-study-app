import { useEffect, useRef, useState } from 'react'
import type { Size } from '../rules/road'
import type { Run } from '../rules/round'
import { wayPoints } from './geometry'
import { playFlight, playGallop, playGate, playStar, playWonder } from './sounds'
import { sayNumber } from './voice'

/** Between two points of the way: an edge and a middle. */
export const STRIDE_MS = 190
export const PEEK_MS = 1200
export const BACK_MS = 600
export const FLIGHT_MS = 2400
export const ENTER_MS = 900
/** The last step, from the board to the gate. */
export const GATE_MS = 300

/** run → (peek → back), or run → (flight →) enter. */
export type Phase = 'run' | 'peek' | 'back' | 'flight' | 'enter'
export interface Running {
  run: Run
  phase: Phase
  /** How many cells of the drawn road have been passed. */
  passed: number
}

export const strides = (size: Size, run: Run) => Math.max(...run.ways.map((way) => wayPoints(size, way).length - 1))

/** Plays what is already settled, step by step. */
export function useRun(size: Size, { onArrive }: { onArrive: () => void }) {
  const [running, setRunning] = useState<Running | null>(null)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const arrive = useRef(onArrive)
  useEffect(() => {
    arrive.current = onArrive
  })
  const clear = () => {
    timers.current.forEach(clearTimeout)
    timers.current = []
  }
  useEffect(() => clear, [])

  const start = (run: Run) => {
    clear()
    const at = (ms: number, act: () => void) => timers.current.push(setTimeout(act, ms))
    const phase = (next: Phase) => setRunning((now) => now && { ...now, phase: next })
    const length = strides(size, run) * STRIDE_MS
    setRunning({ run, phase: 'run', passed: 0 })
    playGallop(length / 1000)
    run.sums.forEach((sum, i) => {
      at((i * 2 + 1) * STRIDE_MS, () => {
        setRunning((now) => now && { ...now, passed: i + 1 })
        if (sum === (run.sums[i - 1] ?? 0)) return
        playStar(sum)
        sayNumber(sum)
      })
    })
    if (!run.arrived) {
      at(length, () => {
        phase('peek')
        playWonder()
      })
      at(length + PEEK_MS, () => phase('back'))
      at(length + PEEK_MS + BACK_MS, () => setRunning(null))
      return
    }
    let now = length
    if (run.first) {
      at(now, () => {
        phase('flight')
        playFlight()
      })
      now += FLIGHT_MS
    }
    at(now, () => {
      phase('enter')
      playGate()
    })
    at(now + ENTER_MS + GATE_MS, () => arrive.current())
  }

  /** Straight back to the start, to put the road right. */
  const stop = () => {
    clear()
    setRunning(null)
  }
  return { running, start, stop }
}
