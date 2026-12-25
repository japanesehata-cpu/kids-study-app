import type { CSSProperties } from 'react'
import { isForTable, type Topping } from '../rules/cake'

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

export const percent = (part: number) => `${part * 100}%`

/** What stands on the table hides what is behind it. */
export const toppingLook = ({ id, x, y }: Topping): { className: string; style: CSSProperties } => ({
  className: `cake-topping${isForTable(id) ? ` tableware ${id}` : ''}`,
  style: { left: percent(x), top: percent(y), zIndex: isForTable(id) ? Math.round(y * 100) : undefined },
})
