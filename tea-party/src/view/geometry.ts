export const centreOf = (el: Element | null) => {
  const r = el?.getBoundingClientRect()
  return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : { x: 0, y: 0 }
}

/** Dropping something near is good enough. */
const REACH = 30

export function isOver(el: Element, target: Element | null, reach = REACH): boolean {
  const r = target?.getBoundingClientRect()
  if (!r) return false
  const { x, y } = centreOf(el)
  return x > r.left - reach && x < r.right + reach && y > r.top - reach && y < r.bottom + reach
}
