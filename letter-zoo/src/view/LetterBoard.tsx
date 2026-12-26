import { motion } from 'framer-motion'
import { useRef, useState } from 'react'
import type { Board } from '../rules/board'
import { isUsed } from '../rules/board'
import { GuideHand } from './GuideHand'
import { PictureArt } from './PictureArt'
import { middleOf } from './geometry'
import type { Help } from './useHelp'
import { useTrace } from './useTrace'

interface Props {
  board: Board
  help: Help
  /** The name that help is given with. */
  helpPath: number[] | null
  onLetter: (letter: string, count: number) => void
  onFind: (index: number) => void
  onNear: () => void
  onMiss: () => void
}

export function LetterBoard({ board, help, helpPath, onLetter, onFind, onNear, onMiss }: Props) {
  const frame = useRef<HTMLDivElement>(null)
  const [shaking, setShaking] = useState<{ cells: number[]; id: number }>({ cells: [], id: 0 })
  const { path, tap, handlers } = useTrace(board, frame, {
    onLetter, onFind, onNear,
    onLetGo: (cells) => {
      setShaking((s) => ({ cells, id: s.id + 1 }))
      onMiss()
    },
  })
  const line = (cells: number[]) => cells.map((cell) => middleOf(board, cell)).map(({ x, y }) => `${x},${y}`).join(' ')
  return (
    <div ref={frame} className="board" style={{ gridTemplateColumns: `repeat(${board.cols}, 1fr)`, gridTemplateRows: `repeat(${board.rows}, 1fr)` }} {...handlers}>
      {board.cells.map((letter, cell) => {
        if (letter === null) {
          return <span key={cell} className="flower-cell"><PictureArt name="flower" emoji="🌸" /></span>
        }
        const used = isUsed(board, cell)
        const state = used ? ' used' : path.includes(cell) ? ' joined' : ''
        const fidget = help === 1 && helpPath?.[0] === cell && path.length === 0
        const shake = shaking.cells.includes(cell) && !state
        return (
          <motion.div key={cell} className="cell" initial={{ rotateY: 90, opacity: 0 }} animate={{ rotateY: 0, opacity: 1 }} transition={{ delay: 0.03 * cell, duration: 0.28 }}>
            <button
              // A new shake has to start from the beginning.
              key={shake ? shaking.id : 0}
              type="button" data-cell={cell} disabled={used} lang={/[a-z]/.test(letter) ? 'en' : 'ja'}
              className={`letter${state}${fidget ? ' fidget' : ''}${shake ? ' shake' : ''}`}
              // The finger has been dealt with already; only a click without one is new.
              onClick={(e) => e.detail === 0 && tap(cell)}
            >
              {letter}
            </button>
          </motion.div>
        )
      })}
      <svg className="lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {board.words.filter((w) => w.found).map((w) => <polyline key={`${w.lang}-${w.animal}`} className="found-line" points={line(w.path)} />)}
        {path.length > 1 && <polyline className="trace-line" points={line(path)} />}
      </svg>
      {help === 2 && helpPath && <GuideHand key={helpPath.join()} points={helpPath.map((cell) => middleOf(board, cell))} />}
    </div>
  )
}
