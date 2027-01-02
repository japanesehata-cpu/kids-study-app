import { useEffect, useRef } from 'react'

/** Calls `onQuiet` when nothing has been touched for so long; never while `ms` is null. A touch starts the waiting again,
 * and nothing happens while the app is in the background. */
export function useQuiet(ms: number | null, onQuiet: () => void): void {
  const act = useRef(onQuiet)
  useEffect(() => {
    act.current = onQuiet
  })
  useEffect(() => {
    if (ms === null) return
    let timer: ReturnType<typeof setTimeout>
    const wait = () => {
      clearTimeout(timer)
      if (!document.hidden) timer = setTimeout(() => act.current(), ms)
    }
    wait()
    window.addEventListener('pointerdown', wait, true)
    document.addEventListener('visibilitychange', wait)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('pointerdown', wait, true)
      document.removeEventListener('visibilitychange', wait)
    }
  }, [ms])
}
