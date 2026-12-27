import { motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { useTouch } from '../lib/useTouch'

interface Props {
  label: string
  onTouch: () => void
  children: ReactNode
  /** Shakes its head whenever this grows. */
  noes?: number
  /** Dances along whenever this changes to another number above zero. */
  cheer?: number
  /** Already in the row. */
  gone?: boolean
  /** The hand points here in the very first round. */
  pointed?: boolean
  className?: string
}

/** A friend or an instrument waiting below the street. */
export function Choice({ label, onTouch, children, noes = 0, cheer = 0, gone = false, pointed = false, className = '' }: Props) {
  const touch = useTouch(onTouch)
  return (
    <button type="button" className={`plain-button choice ${className}${gone ? ' gone' : ''}`} aria-label={label} data-pointed={pointed || undefined} {...touch}>
      <motion.span key={`no${noes}`} className="choice-body" animate={noes > 0 ? { x: [0, -9, 9, -7, 7, 0], rotate: [0, -4, 4, -3, 3, 0] } : {}} transition={{ duration: 0.55, delay: 0.25 }}>
        <motion.span key={`yes${cheer}`} className="choice-body" animate={cheer > 0 ? { y: ['0%', '-10%', '0%'] } : {}} transition={{ duration: 0.45 }}>
          {children}
        </motion.span>
      </motion.span>
    </button>
  )
}
