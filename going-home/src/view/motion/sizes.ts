import type { Tool } from '../../rules/tools'

/* How large the tools are, in units of which the cat is 100 tall. The pictures are cut to these
 * proportions by scripts/prepare_pictures.py. */

export interface Size {
  width: number
  height: number
}

export const SIZES: Record<Exclude<Tool, 'bridge'>, Size> = {
  boat: { width: 100, height: 40 },
  ring: { width: 84, height: 54 },
  stairs: { width: 118, height: 110 },
  sprout: { width: 44, height: 58 },
  umbrella: { width: 92, height: 92 },
  slide: { width: 138, height: 108 },
  balloon: { width: 84, height: 116 },
}
/** So much of the bridge lies on each bank. */
const BANK = 14

export const sizeOf = (tool: Tool, zone: number): Size => (tool === 'bridge' ? { width: zone + 2 * BANK, height: (zone + 2 * BANK) * 0.475 } : SIZES[tool])

/** The rim of the flower pot, out of which the beanstalk grows, and its leaf at the top. */
export const POT_RIM = 35
export const STALK = 118
