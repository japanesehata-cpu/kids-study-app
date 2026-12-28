import type { Level, SpotDifferenceQuestion } from '../types'
import { SPOT_PICTURES, type SpotChange, type SpotPicture } from '../spotPictures'
import { shuffle } from '../../lib/shuffle'

/** Per level: how many differences, and which sizes they may have (1 large, 2 medium,
 * 3 small). The sizes in an earlier group are used up before a later one is touched. */
const BOARD: Record<Level, { differences: number; sizes: SpotChange['size'][][] }> = {
  1: { differences: 2, sizes: [[1]] },
  2: { differences: 3, sizes: [[1]] },
  3: { differences: 3, sizes: [[1, 2]] },
  4: { differences: 4, sizes: [[1, 2, 3]] },
  5: { differences: 5, sizes: [[2, 3], [1]] },
  // Never reached — spotDifference caps at ★5 (see CATEGORY_MAX_LEVEL).
  6: { differences: 5, sizes: [[2, 3], [1]] },
}

/** Panel width / height: the pictures' own 3:2 shape (see .spot-scene-panel). */
const PANEL_ASPECT_RATIO = 1.5

/** The least distance between the middles of two differences, in % of the panel's width —
 * 50px (the smallest area to touch) on a panel as narrow as 330px. */
export const MIN_DISTANCE = 15

const middle = ([left, right, top, bottom]: SpotChange['area']) => ({
  x: (left + right) / 2,
  y: (top + bottom) / 2 / PANEL_ASPECT_RATIO,
})

export function distance(a: SpotChange, b: SpotChange): number {
  const [p, q] = [middle(a.area), middle(b.area)]
  return Math.hypot(p.x - q.x, p.y - q.y)
}

function subSkillForLevel(level: Level): string {
  if (level >= 3) return 'spot-subtle'
  if (level === 2) return 'spot-similar'
  return 'spot-obvious'
}

/** Picks the differences one by one, each far enough from the others to be touched on its
 * own. Every scene has enough room for this at every level (checked by the tests). */
function pickDifferences(changes: SpotChange[], level: Level): SpotChange[] {
  const { differences, sizes } = BOARD[level]
  let picked: SpotChange[] = []
  for (let attempt = 0; attempt < 50 && picked.length < differences; attempt++) {
    picked = []
    for (const change of sizes.flatMap((group) => shuffle(changes.filter((c) => group.includes(c.size))))) {
      if (picked.length === differences) break
      if (picked.every((other) => distance(other, change) >= MIN_DISTANCE)) picked.push(change)
    }
  }
  return picked
}

export function generateSpotDifferenceQuestion(
  level: Level,
  picture: SpotPicture = SPOT_PICTURES[Math.floor(Math.random() * SPOT_PICTURES.length)],
): SpotDifferenceQuestion {
  return {
    id: `spot-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    category: 'spotDifference',
    level,
    scene: picture.id,
    repainted: picture.changes.filter(() => Math.random() < 0.5).map((c) => c.id),
    differences: pickDifferences(picture.changes, level).map((c) => c.id),
    subSkill: subSkillForLevel(level),
  }
}
