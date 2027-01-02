import { useEffect, useRef } from 'react'

/** Calls `then` after so long; never while `ms` is null. With `untouched`, every touch starts
 * the waiting again. Nothing happens while the app is in the background. */
export function useLater(ms: number | null, then: () => void, untouched = false): void {
  const act = useRef(then)
  useEffect(() => {
    act.current = then
  })
  useEffect(() => {
    if (ms === null) return
    let timer: ReturnType<typeof setTimeout>
    const wait = () => {
      clearTimeout(timer)
      if (!document.hidden) timer = setTimeout(() => act.current(), ms)
    }
    wait()
    if (untouched) window.addEventListener('pointerdown', wait, true)
    document.addEventListener('visibilitychange', wait)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('pointerdown', wait, true)
      document.removeEventListener('visibilitychange', wait)
    }
  }, [ms, untouched])
}
