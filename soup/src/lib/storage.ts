/* Keys start with "magic-soup:" — two other apps, まなびフレンズ and おとぎパズル, keep the
 * children's records in the same localStorage, and this one must never touch them. */

export function readJson(key: string): unknown {
  try {
    const raw = window.localStorage.getItem(key)
    return raw === null ? null : JSON.parse(raw)
  } catch {
    return null
  }
}

export function removeKey(key: string): void {
  try {
    window.localStorage.removeItem(key)
  } catch {
    // Storage unavailable: nothing was remembered in the first place.
  }
}

export function writeJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Storage unavailable or full: the game goes on, it just won't be remembered.
  }
}
