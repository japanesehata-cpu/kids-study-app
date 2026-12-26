import type { Board } from '../rules/board'

/** The middle of a cell, in parts (0-100) of the board. */
export const middleOf = ({ cols, rows }: Pick<Board, 'cols' | 'rows'>, cell: number) => ({
  x: (((cell % cols) + 0.5) / cols) * 100,
  y: ((Math.floor(cell / cols) + 0.5) / rows) * 100,
})
