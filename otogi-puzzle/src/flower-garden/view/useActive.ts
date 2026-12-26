import { useEffect, useState } from 'react'

/** True for the given time after `key` changes to something new; never while it is null. */
export function useActive(key: number | null, milliseconds: number): boolean {
  const [over, setOver] = useState<number | null>(null)
  useEffect(() => {
    if (key === null) return
    const timer = setTimeout(() => setOver(key), milliseconds)
    return () => clearTimeout(timer)
  }, [key, milliseconds])
  return key !== null && over !== key
}
