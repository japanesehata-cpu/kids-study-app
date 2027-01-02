import { useEffect, useState } from 'react'

export const HELP_AFTER_MS = 8000
/** After so many wrong ways to join the letters, help comes without waiting. */
export const MISSES_MAX = 3

/** 1: a letter fidgets. 2: the hand shows how. */
export type Help = 0 | 1 | 2

/** Grows while no finger touches or moves, and is gone as soon as one does. A finger that
 * only rests on the screen does not hold it back. `step` starts the waiting again. */
export function useHelp(step: string, misses: number, atOnce: boolean): Help {
  const [given, setGiven] = useState<{ step: string; help: Help }>({ step, help: 0 })
  useEffect(() => {
    const setHelp = (help: Help) => setGiven({ step, help })
    let timers: ReturnType<typeof setTimeout>[] = []
    const wait = (first: number) => {
      timers.forEach(clearTimeout)
      timers = [setTimeout(() => setHelp(1), first), setTimeout(() => setHelp(2), first + HELP_AFTER_MS)]
    }
    const restart = () => {
      setHelp(0)
      wait(HELP_AFTER_MS)
    }
    if (atOnce) timers = [setTimeout(() => setHelp(2), 900)]
    else wait(misses > 0 && misses % MISSES_MAX === 0 ? 400 : HELP_AFTER_MS)
    const signs = ['pointerdown', 'pointermove', 'pointerup']
    for (const sign of signs) window.addEventListener(sign, restart, true)
    return () => {
      setHelp(0)
      timers.forEach(clearTimeout)
      for (const sign of signs) window.removeEventListener(sign, restart, true)
    }
  }, [step, misses, atOnce])
  // What was given for the last step is not for this one.
  return given.step === step ? given.help : 0
}
