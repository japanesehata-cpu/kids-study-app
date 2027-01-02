import type { ComponentType } from 'react'

export interface GameProps {
  /** Which of the game's own screens to open; undefined means play. */
  start?: string
  onHome: () => void
}

/** Everything Home needs to know about a game. */
export interface GameEntry {
  id: string
  name: string
  Character: ComponentType
  /** The address of the picture behind them. */
  backdrop: string
  Game: ComponentType<GameProps>
  /** A second button on Home that opens one of the game's own screens. */
  extra?: { start: string; label: string; Icon: ComponentType }
  /** Starting all over: what the child is about to lose, and how to forget it. */
  restart: { warning: string; erase: () => void }
}
