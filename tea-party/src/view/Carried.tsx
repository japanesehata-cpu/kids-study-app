import { motion } from 'framer-motion'
import type { CSSProperties, ReactNode } from 'react'
import { SLIP } from '../lib/usePress'
import { playHold } from './sounds'
import { useCarry, type Touches } from './useCarry'

interface Props {
  touches: Touches
  label: string
  className: string
  children: ReactNode
  style?: CSSProperties
  /** How far a finger may slip and still have tapped. */
  slack?: number
  /** For the guiding hand and for finding it on the screen. */
  data?: Record<`data-${string}`, string | number>
  onTap: () => void
  onDrop: (el: HTMLElement, moved: { x: number; y: number }) => boolean
}

/** Something to tap or to carry. */
export function Carried({ touches, label, className, children, style, slack = SLIP, data, onTap, onDrop }: Props) {
  const { x, y, handlers } = useCarry({ touches, slack, onHold: playHold, onTap, onDrop })
  return (
    <motion.button type="button" className={`plain-button ${className}`} aria-label={label} style={{ ...style, x, y }} whileTap={{ scale: 1.2, zIndex: 5 }} {...data} {...handlers}>
      {children}
    </motion.button>
  )
}
