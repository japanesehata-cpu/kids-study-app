/* The timetable of one thing that moves. Written as a list of points, so that every move can be
 * checked without drawing it, and stopped anywhere for a photo. */

export const POSES = ['stand', 'walk', 'sit', 'hang', 'wet', 'dizzy', 'wonder', 'joy'] as const
export type Pose = (typeof POSES)[number]

export interface State {
  x: number
  y: number
  /** Degrees, clockwise. */
  turn: number
  scale: number
  /** 0 is gone, 1 is there. */
  seen: number
  /** How far the beanstalk has come out of its pot. */
  grow: number
  /** Facing left. */
  flip: boolean
  pose: Pose
}

type Ease = 'even' | 'in' | 'out' | 'both'

interface Key extends State {
  at: number
  ease: Ease
  /** Jumps on the way here, and how high. */
  hops: number
  lift: number
  /** Swings on the way here, and how far. */
  sways: number
  swing: number
  /** On the shelf, wherever that is on this screen. */
  shelf: boolean
}

type Move = Partial<Omit<Key, 'at'>>

const REST: Key = {
  at: 0, x: 0, y: 0, turn: 0, scale: 1, seen: 1, grow: 0, flip: false, pose: 'stand', ease: 'both', hops: 0, lift: 0, sways: 0, swing: 0, shelf: false,
}
/** What belongs to one move only and is not carried on to the next. */
const ONCE = { ease: 'both', hops: 0, lift: 0, sways: 0, swing: 0, shelf: false } as const

export class Track {
  readonly keys: Key[]

  constructor(start: Move) {
    this.keys = [{ ...REST, ...start }]
  }

  get end(): number {
    return this.keys[this.keys.length - 1].at
  }

  /** Pose and direction change at once and hold on the way; everything else glides there. */
  to(seconds: number, move: Move): this {
    const last = this.keys[this.keys.length - 1]
    this.keys.push({ ...last, ...ONCE, ...move, at: last.at + seconds })
    return this
  }

  wait(seconds: number, move: Move = {}): this {
    return seconds > 0 ? this.to(seconds, move) : this
  }

  until(at: number): this {
    return this.wait(at - this.end)
  }
}

const EASES: Record<Ease, (p: number) => number> = {
  even: (p) => p,
  in: (p) => p * p,
  out: (p) => 1 - (1 - p) ** 2,
  both: (p) => (p < 0.5 ? 2 * p * p : 1 - 2 * (1 - p) ** 2),
}

const WALK_STEPS_PER_SECOND = 5
const mix = (a: number, b: number, p: number) => a + (b - a) * p

/** `shelf`: where the shelf is, for the points that are on it. */
export function stateAt({ keys }: Track, seconds: number, shelf?: { x: number; y: number }): State {
  const place = (key: Key): Key => (key.shelf && shelf ? { ...key, ...shelf } : key)
  const next = keys.findIndex(({ at }) => at > seconds)
  if (next === -1) return place(keys[keys.length - 1])
  if (next === 0) return place(keys[0])
  const from = place(keys[next - 1])
  const to = place(keys[next])
  const passed = (seconds - from.at) / (to.at - from.at)
  const p = EASES[to.ease](passed)
  // One picture is enough to walk with, when she toddles from foot to foot.
  const walks = to.pose === 'walk' && Math.hypot(to.x - from.x, to.y - from.y) > 1 ? Math.sin(Math.PI * WALK_STEPS_PER_SECOND * (seconds - from.at)) * Math.sin(Math.PI * passed) ** 0.5 : 0
  return {
    x: mix(from.x, to.x, p),
    y: mix(from.y, to.y, p) + to.lift * Math.abs(Math.sin(Math.PI * to.hops * passed)) + 4 * Math.abs(walks),
    turn: mix(from.turn, to.turn, p) + to.swing * Math.sin(2 * Math.PI * to.sways * passed) + 4 * walks,
    scale: mix(from.scale, to.scale, p),
    seen: mix(from.seen, to.seen, p),
    grow: mix(from.grow, to.grow, p),
    flip: to.flip,
    pose: to.pose,
  }
}
