import { isSpecial, type Animal, type Friend, type Tailed } from '../rules/friends'
import type { Cover, Part } from '../rules/rounds'

/* How to hide a friend behind something (docs/architecture.md 4「隠し方」). Lengths are parts
 * of the width of the hiding place; heights begin at the ground. The friend is as high as the
 * place is wide, and all are drawn in the same frame of 460 x 575 points, standing alike. */

const FRAME = { width: 460, height: 575 }
const FRIEND_WIDTH = FRAME.width / FRAME.height

/** Measured by scripts/prepare_pictures.py: where the cover is lowest across the width of a
 * head, how high it mostly is in the middle, and how far it reaches to the right: near the ground,
 * and at least, up to the top of a big tail. */
export const COVER_SHAPE: Record<Cover, { top: number; brim: number; right: number; side: number }> = {
  bush: { top: 0.462, brim: 0.553, right: 0.979, side: 0.853 },
  flowerbush: { top: 0.476, brim: 0.568, right: 0.982, side: 0.873 },
  stump: { top: 0.552, brim: 0.591, right: 0.945, side: 0.803 },
  log: { top: 0.429, brim: 0.43, right: 0.992, side: 0.923 },
  rock: { top: 0.48, brim: 0.578, right: 0.977, side: 0.886 },
  mushrooms: { top: 0.489, brim: 0.551, right: 0.985, side: 0.883 },
}

/** Where the drawing begins at the top. */
const HEAD: Record<Friend, number> = {
  rabbit: 9, penguin: 61, chick: 50, bear: 69, owl: 100, squirrel: 62, sheep: 40, unicorn: 7, lion: 33, kitten: 54, dragon: 49, puppy: 65,
  strawberryFairy: 25, mermaid: 25, sunFairy: 25, grapeWitch: 25, starWizard: 25, flowerFairy: 25,
  bubbleFairy: 25, rainbowQueen: 25, smallPrincess: 25, ballerina: 25, angel: 25, shoemaker: 25,
}
/** The middle of the eyes. */
const EYES: Record<Animal, number> = {
  rabbit: 250, penguin: 214, chick: 230, bear: 204, owl: 235, squirrel: 245, sheep: 217, unicorn: 221, lion: 217, kitten: 207, dragon: 217, puppy: 213,
}
/** Whose hats push the eyes further down. */
const HATS: readonly Friend[] = ['grapeWitch', 'starWizard', 'shoemaker']

/** Nothing, the ears or the hat, the eyes, the whole face. */
export type Shown = 0 | 1 | 2 | 3

/** Down to which point the friend can be seen. */
function cutOf(friend: Friend, shown: Shown): number {
  if (shown === 0) return HEAD[friend] - 16
  if (!isSpecial(friend)) return EYES[friend] + [-62, 48, 113][shown - 1]
  return (HATS.includes(friend) ? [135, 305, 345] : [130, 255, 310])[shown - 1]
}

/** Right of `x`, between `top` and `bottom`, it is all tail. `ground`: what comes to lie on the
 * ground. A thin tail leaves the body near the ground, a bushy one all the way up. */
const TAIL: Record<Tailed, { x: number; top: number; bottom: number; ground: number; scale: number; from: 'right' | 'side' }> = {
  squirrel: { x: 357, top: 218, bottom: 366, ground: 395, scale: 1.3, from: 'side' },
  lion: { x: 372, top: 370, bottom: 490, ground: 512, scale: 1.5, from: 'right' },
}
/** So far the cut edge of a tail reaches behind the cover. */
const TUCKED = 0.025
/** Ears end above this, wings and tails begin below it. */
const EARS_END = 216

/** For the friend's own frame: moves in percent of its size, growing from the soles. */
export interface Pose {
  x: string
  y: string
  scale: number
  clipPath: string
}

const percent = (part: number) => `${(part * 100).toFixed(1)}%`
const WHOLE = 'inset(0% 0% 0% 0%)'

export function peek(friend: Friend, cover: Cover, shown: Shown): Pose {
  const { top, brim } = COVER_SHAPE[cover]
  const cut = cutOf(friend, shown)
  // Down to where the cover is lowest.
  const end = Math.max(EARS_END, cut + (brim - top) * FRAME.height + 8)
  return {
    x: '0%', y: percent(1 - cut / FRAME.height - (shown === 0 ? top : brim)), scale: 1,
    clipPath: shown === 1 && !isSpecial(friend) ? `inset(0% 0% ${percent(1 - end / FRAME.height)} 0%)` : WHOLE,
  }
}

/** Nothing but the tail, looking out at the side. */
export function peekTail(friend: Tailed, cover: Cover): Pose {
  const { x, top, bottom, ground, scale, from } = TAIL[friend]
  const tail = 0.5 + (x / FRAME.width - 0.5) * FRIEND_WIDTH * scale
  return {
    x: percent((COVER_SHAPE[cover][from] - TUCKED - tail) / FRIEND_WIDTH), y: percent((1 - ground / FRAME.height) * scale), scale,
    clipPath: `inset(${percent(top / FRAME.height)} 0% ${percent(1 - bottom / FRAME.height)} ${percent(x / FRAME.width)})`,
  }
}

export const poseOf = (friend: Friend, cover: Cover, shown: Shown, part: Part): Pose =>
  part === 'tail' && shown === 1 ? peekTail(friend as Tailed, cover) : peek(friend, cover, shown)

/** In front of the cover, or high above it on the way there. */
export const IN_FRONT: Pose = { x: '0%', y: '4%', scale: 1, clipPath: WHOLE }
export const IN_THE_AIR: Pose = { x: '0%', y: '-62%', scale: 1, clipPath: WHOLE }

export interface Spot {
  /** The middle, and the ground, in percent of the scene. */
  x: number
  y: number
}
/** Where the hiding places stand; further back first, so that those in front cover them. */
export const SPOTS: Record<number, Spot[]> = {
  1: [{ x: 50, y: 12 }],
  2: [{ x: 26, y: 18 }, { x: 74, y: 18 }],
  3: [{ x: 50, y: 49 }, { x: 26, y: 9 }, { x: 74, y: 9 }],
  4: [{ x: 26, y: 49 }, { x: 74, y: 49 }, { x: 26, y: 7 }, { x: 74, y: 7 }],
  5: [{ x: 23, y: 56 }, { x: 77, y: 56 }, { x: 50, y: 32 }, { x: 23, y: 7 }, { x: 77, y: 7 }],
}
