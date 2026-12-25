import type { ColorId } from '../rules/ingredients'

export interface Paint {
  soft: string
  strong: string
  edge: string
}

/** One table for the friends and the soup: what is in the pot is what jumps out of it. */
export const PAINTS: Record<ColorId, Paint> = {
  strawberry: { soft: '#ffc6da', strong: '#ff86b0', edge: '#d95f92' },
  drop: { soft: '#c3e8fc', strong: '#6fc3f3', edge: '#4299cf' },
  lemon: { soft: '#fff2a8', strong: '#ffd83d', edge: '#cf9f22' },
  grape: { soft: '#dfcdfb', strong: '#ae85ee', edge: '#8460c7' },
}
