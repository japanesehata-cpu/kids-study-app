import { motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { useTouch } from '../lib/useTouch'

interface Props {
  label: string
  onTouch: () => void
  children: ReactNode
  /** Dances along whenever this changes to another number above zero. */
  cheer?: number
  className?: string
}

/** A friend or an instrument waiting below the street. */
export function Choice({ label, onTouch, children, cheer = 0, className = '' }: Props) {
  const touch = useTouch(onTouch)
  return (
    <button type="button" className={`plain-button choice ${className}`} aria-label={label} {...touch}>
      <motion.span key={cheer} className="choice-body" animate={cheer > 0 ? { y: ['0%', '-10%', '0%'] } : {}} transition={{ duration: 0.45 }}>
        {children}
      </motion.span>
    </button>
  )
}
