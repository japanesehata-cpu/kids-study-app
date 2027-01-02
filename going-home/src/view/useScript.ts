import { useEffect, useRef, useState, type RefObject } from 'react'
import type { Cue } from './motion/acts'
import { stateAt, type State, type Track } from './motion/track'

export interface Script {
  cat: Track
  tool?: Track
  cues: Cue[]
  seconds: number
  shelf?: { x: number; y: number }
  /** What comes after it. */
  then: () => void
}

/** A frame that took longer than this was a pause: nothing is skipped after one. */
const LONGEST_FRAME = 0.1

/** Puts a thing where the timetable says. Written past React, sixty times a second. */
export function place(element: HTMLElement | null, { x, y, turn, scale, seen, grow, flip, pose }: State): void {
  if (!element) return
  element.style.transform = `translate(calc(var(--u) * ${x.toFixed(2)}), calc(var(--u) * ${(-y).toFixed(2)})) rotate(${turn.toFixed(2)}deg) scale(${(flip ? -scale : scale).toFixed(3)}, ${scale.toFixed(3)})`
  element.style.opacity = seen.toFixed(2)
  element.style.setProperty('--grow', grow.toFixed(3))
  element.dataset.pose = pose
}

/** Plays one script after another: the cat and the tool move, and every cue comes in time.
 * `over` is the near side of a tool in which she sits. */
export function useScript(cat: RefObject<HTMLElement | null>, tool: RefObject<HTMLElement | null>, over: RefObject<HTMLElement | null>, onCue: (cue: Cue, cat: State) => void) {
  const [script, setScript] = useState<Script | null>(null)
  const cued = useRef(onCue)
  useEffect(() => {
    cued.current = onCue
  })

  useEffect(() => {
    if (!script) return
    const { shelf, seconds, then } = script
    const cues = [...script.cues].sort((a, b) => a.at - b.at)
    let passed = 0
    let last: number | null = null
    let frame = 0
    const show = () => {
      const now = stateAt(script.cat, passed, shelf)
      place(cat.current, now)
      if (script.tool) {
        const moved = stateAt(script.tool, passed, shelf)
        place(tool.current, moved)
        place(over.current, moved)
      }
      while (cues.length > 0 && cues[0].at <= passed) cued.current(cues.shift()!, now)
    }
    const tick = (time: number) => {
      passed += Math.min(LONGEST_FRAME, last === null ? 0 : (time - last) / 1000)
      last = time
      show()
      if (passed < seconds) frame = requestAnimationFrame(tick)
      else then()
    }
    show()
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [script, cat, tool, over])

  return [script, setScript] as const
}
