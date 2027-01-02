import { fits, type Place, type Tool } from '../../rules/tools'
import { CLOUD, WATER, type Layout, type Zone } from './layout'
import { POT_RIM, STALK, sizeOf } from './sizes'
import { Track, type Pose } from './track'

/* What the cat does with a tool (docs/functional-design.md 3.3): a way across where it helps,
 * and something to laugh about where it does not, which shows the reason. */

export type Sound =
  | 'place' | 'hop' | 'splash' | 'boing' | 'bump' | 'float' | 'glide' | 'slide' | 'grow' | 'shrink' | 'rock'
  | 'steps' | 'stair' | 'wet' | 'shake' | 'teeter' | 'wonder' | 'cross' | 'glow' | 'back'
export interface Cue {
  at: number
  sound: Sound
}

export interface Act {
  cat: Track
  tool: Track
  /** The cat sits in it, so that it hides her feet. */
  front: boolean
  cues: Cue[]
  seconds: number
  /** The moment that shows best how it is done. */
  photo: number
}

interface Point {
  x: number
  y: number
}

interface Scene {
  cat: Track
  tool: Track
  zone: Zone
  from: Point
  to: Point
  /** The middle of the place. */
  middle: number
  cue: (sound: Sound, at?: number) => void
  front: () => void
  photo: (at: number) => void
}

/** The tool comes down here, and so long it takes. */
const LANDING = 0.45
/** From her feet to her paws, when she holds on to something above her head. */
export const HOLD = 84
/** The seat of the boat and the ring above their lowest point. */
const SEAT = 14
/** How deep they lie in the water. */
const DRAFT = 12
const FLOATING = WATER - DRAFT
const ABYSS = -260

const along = (a: number, b: number, p: number) => a + (b - a) * p

/* The way across */

function cheer({ cat, to, cue }: Scene, jump: number): void {
  cue('hop')
  cat.to(jump, { ...to, turn: 0, hops: 1, lift: 46, ease: 'even', pose: 'joy' })
  cue('cross')
  cat.to(0.5, { hops: 1, lift: 20, pose: 'joy' })
}

function sail(s: Scene, tool: Tool): void {
  const { cat, zone, from } = s
  const seat = sizeOf(tool, 0).width / 2 + 4
  const upside = tool === 'umbrella'
  const sea = from.y + FLOATING
  const start = zone.left + seat
  const sitting = sea + SEAT
  s.front()
  // It turns around the end of its handle, which is then on top.
  s.tool.to(LANDING, { x: start, y: upside ? sea + sizeOf('umbrella', 0).height : sea, turn: upside ? 180 : 0 })
  s.cue('place', LANDING)
  cat.wait(LANDING + 0.1)
  s.cue('hop')
  cat.to(0.4, { x: start, y: sitting, hops: 1, lift: 48, ease: 'even', pose: 'joy' }).wait(0.1, { pose: 'sit' })
  s.tool.until(cat.end)
  s.cue('rock')
  s.photo(cat.end + 0.8)
  const rocking = { x: zone.right - seat, sways: 2, swing: 6 } as const
  cat.to(1.6, { ...rocking, pose: 'sit' })
  s.tool.to(1.6, rocking)
  cheer(s, 0.45)
}

function walkOver(s: Scene): void {
  const { cat, zone, from, middle } = s
  s.tool.to(LANDING, { x: middle, y: from.y - 5 })
  s.cue('place', LANDING)
  cat.wait(LANDING)
  s.cue('steps')
  const top = sizeOf('bridge', zone.right - zone.left).height * 0.5
  cat.to(0.35, { x: zone.left, pose: 'walk', ease: 'in' })
  s.photo(cat.end + 0.55)
  // Up the arch and down again.
  cat.to(0.55, { x: middle, y: from.y + top, pose: 'walk', ease: 'out' }).to(0.55, { x: zone.right, y: from.y, pose: 'walk', ease: 'in' })
  cheer(s, 0.45)
}

function takeStairs(s: Scene): void {
  const { cat, zone, from, to } = s
  const { width } = sizeOf('stairs', 0)
  const up = to.y > from.y
  const foot = up ? zone.right - width : zone.left + width
  s.tool.to(LANDING, { x: up ? zone.right - width / 2 : zone.left + width / 2, y: Math.min(from.y, to.y), flip: !up })
  s.cue('place', LANDING)
  cat.wait(LANDING)
  s.cue('steps')
  cat.to(0.35, { x: up ? foot - 14 : zone.left - 8, pose: 'walk' })
  for (let i = 1; i <= 4; i++) s.cue('stair', cat.end + i * 0.36)
  s.photo(cat.end + 0.9)
  cat.to(1.44, { x: up ? zone.right + 12 : foot + 12, y: to.y, hops: 4, lift: 20, ease: 'even', pose: 'walk' })
  cheer(s, 0.35)
}

/** Up with the leaf, as high as it grows. */
function grow(s: Scene, x: number, y: number): void {
  const { cat, tool } = s
  tool.to(LANDING, { x, y })
  s.cue('place', LANDING)
  cat.wait(LANDING + 0.05)
  s.cue('hop')
  cat.to(0.35, { x, y: y + POT_RIM, hops: 1, lift: 36, ease: 'even', pose: 'joy' })
  tool.until(cat.end)
  s.cue('grow')
  cat.to(1, { y: y + POT_RIM + STALK, pose: 'joy', ease: 'out' })
  tool.to(1, { grow: 1, ease: 'out' })
}

function climb(s: Scene): void {
  grow(s, s.zone.right - 42, s.from.y)
  s.photo(s.cat.end - 0.05)
  cheer(s, 0.45)
}

/** Holding on to something above her head, she goes wherever it goes. */
function holding(s: Scene, tool: Tool): (seconds: number, move: Parameters<Track['to']>[1]) => void {
  const { cat, tool: thing, from } = s
  thing.to(LANDING, { x: from.x, y: from.y + HOLD, flip: false })
  s.cue('place', LANDING)
  cat.wait(LANDING).wait(0.1, { pose: 'hang' })
  thing.until(cat.end)
  const swinging = tool === 'balloon' ? 0.4 : 1
  return (seconds, move) => {
    cat.to(seconds, { pose: 'hang', ...move, swing: (move.swing ?? 0) * swinging })
    thing.to(seconds, { ...move, pose: 'stand', swing: (move.swing ?? 0) * swinging, ...(move.y === undefined ? {} : { y: move.y + HOLD }) })
  }
}

function fly(s: Scene): void {
  const { zone, from, to, middle } = s
  const go = holding(s, 'balloon')
  const top = Math.max(from.y, to.y) + (zone.place === 'rain' ? CLOUD - 20 : 64)
  s.cue('float')
  go(0.9, { y: top, x: along(from.x, middle, 0.3), ease: 'both', sways: 1, swing: 5 })
  s.photo(s.cat.end + 0.5)
  go(1, { x: along(middle, to.x, 0.7), ease: 'even', sways: 1, swing: 6 })
  go(0.7, { ...to, ease: 'both' })
  s.cue('cross')
  s.cat.to(0.5, { hops: 1, lift: 20, pose: 'joy' })
  s.tool.to(1, { x: to.x + 40, y: to.y + 420, seen: 0, ease: 'in' })
}

function walkInTheRain(s: Scene): void {
  const { from, to, zone } = s
  const go = holding(s, 'umbrella')
  s.cue('steps')
  s.cue('steps', s.cat.end + 0.9)
  s.photo(s.cat.end + 0.9)
  go(1.9, { x: to.x, y: from.y, hops: 7, lift: 5, ease: 'even', sways: 3.5, swing: 3 })
  s.cue('cross')
  s.cat.to(0.5, { hops: 1, lift: 30, pose: 'joy' })
  // It stays behind at the edge of the rain.
  s.tool.to(0.4, { x: zone.right + 4, y: from.y - 4, turn: -24 })
}

function glideDown(s: Scene): void {
  const { zone, from, to } = s
  const go = holding(s, 'umbrella')
  s.cue('steps')
  go(0.4, { x: zone.left - 6, y: from.y, hops: 2, lift: 5, ease: 'even' })
  go(0.25, { x: zone.left + 34, y: from.y + 26, ease: 'out' })
  s.cue('glide')
  s.photo(s.cat.end + 0.75)
  go(1.5, { x: to.x - 16, y: to.y, ease: 'even', sways: 1.5, swing: 12 })
  s.cue('cross')
  s.cat.to(0.5, { x: to.x, hops: 1, lift: 24, pose: 'joy' })
  s.tool.to(0.4, { x: zone.right + 6, y: to.y - 4, turn: -24 })
}

function slideDown(s: Scene): void {
  const { cat, tool, zone, from, to } = s
  const { width } = sizeOf('slide', 0)
  tool.to(LANDING, { x: zone.left + width / 2, y: to.y })
  s.cue('place', LANDING)
  cat.wait(LANDING)
  s.cue('steps')
  cat.to(0.35, { x: zone.left - 6, pose: 'walk' }).to(0.2, { x: zone.left + 14, y: from.y - 4, pose: 'sit', turn: 14 })
  s.cue('slide')
  s.photo(cat.end + 0.42)
  cat.to(0.75, { x: zone.left + width - 8, y: to.y + 6, turn: 8, ease: 'in', pose: 'sit' })
  cheer(s, 0.5)
}

/* And back again */

/** The tool goes back to its place on the shelf. */
function putBack({ tool, cat }: Scene, seconds = 0.4): void {
  tool.until(cat.end - seconds)
  tool.to(seconds, { shelf: true, turn: 0, grow: 0, seen: 1, flip: false, ease: 'in' })
}

function look(s: Scene, seconds: number): void {
  s.cue('wonder')
  s.cat.wait(seconds, { pose: 'wonder' })
}

function homeAgain({ cat, from, cue }: Scene, pose: Pose = 'walk'): void {
  cue('steps')
  const seconds = Math.min(0.7, Math.max(0.3, Math.abs(cat.keys[cat.keys.length - 1].x - from.x) / 180))
  cat.to(seconds, { ...from, turn: 0, flip: true, pose }).wait(0.05, { flip: false, pose: 'stand' })
}

/** Out of the water, dripping and laughing. */
function climbOut(s: Scene): void {
  s.cue('hop')
  s.cat.to(0.5, { ...s.from, turn: 0, hops: 1, lift: 90, ease: 'even', pose: 'wet' })
  s.cue('shake')
  s.cat.wait(0.8, { sways: 5, swing: 7, pose: 'wet' })
  s.cat.wait(0.05, { pose: 'stand' })
}

/** Stairs of wood blocks go down like a stone. */
function sink(s: Scene): void {
  const { cat, tool, zone, from } = s
  const x = zone.left + sizeOf('stairs', 0).width / 2 + 4
  tool.to(LANDING, { x, y: from.y + WATER - 46 })
  s.cue('place', LANDING)
  cat.wait(LANDING + 0.1)
  s.cue('hop')
  cat.to(0.4, { x: x - 30, y: from.y - 2, hops: 1, lift: 40, ease: 'even', pose: 'joy' }).wait(0.2, { pose: 'stand' })
  tool.until(cat.end)
  s.cue('splash')
  cat.to(0.5, { y: from.y - 130, ease: 'in', pose: 'wonder' }).wait(0.1)
  tool.to(0.5, { y: from.y - 190, ease: 'in' })
  climbOut(s)
  putBack(s)
}

function slideIntoWater(s: Scene): void {
  const { cat, tool, zone, from } = s
  const { width } = sizeOf('slide', 0)
  const x = zone.left + width / 2 - 24
  tool.to(LANDING, { x, y: from.y - 30 })
  s.cue('place', LANDING)
  cat.wait(LANDING + 0.1)
  s.cue('hop')
  cat.to(0.4, { x: x - width / 2 + 18, y: from.y + 76, hops: 1, lift: 30, ease: 'even', pose: 'sit' }).wait(0.1, { turn: 14 })
  s.cue('slide')
  cat.to(0.55, { x: zone.right - 42, y: from.y - 20, turn: 10, ease: 'in', pose: 'sit' })
  s.cue('splash')
  cat.to(0.2, { y: from.y - 130, pose: 'sit' }).wait(0.1)
  climbOut(s)
  putBack(s)
}

/** Nothing for a boat here: she rocks, and stays where she is. */
function strand(s: Scene, x: number): void {
  const { cat, tool, from } = s
  s.front()
  tool.to(LANDING, { x, y: from.y - 2 })
  s.cue('place', LANDING)
  cat.wait(LANDING + 0.05)
  s.cue('hop')
  cat.to(0.35, { x, y: from.y + SEAT - 2, hops: 1, lift: 40, ease: 'even', pose: 'joy' })
  tool.until(cat.end)
  s.cue('rock')
  cat.to(1, { sways: 2.5, swing: 7, pose: 'sit' })
  tool.to(1, { sways: 2.5, swing: 7 })
  look(s, 0.55)
  s.cue('hop')
  cat.to(0.35, { ...from, hops: 1, lift: 40, ease: 'even', pose: 'stand' })
  putBack(s, 0.35)
}

/** Over the bridge and right against the rock. */
function bump(s: Scene): void {
  const { cat, tool, zone, from, middle } = s
  const size = sizeOf('bridge', zone.right - zone.left)
  const x = middle - 18
  tool.to(LANDING, { x, y: from.y - 3 })
  s.cue('place', LANDING)
  cat.wait(LANDING)
  s.cue('steps')
  cat.to(0.25, { x: x - size.width / 2 + 6, pose: 'walk' })
    .to(0.45, { x, y: from.y + size.height * 0.55, pose: 'walk', ease: 'out' })
    .to(0.35, { x: zone.right - 30, y: from.y + 6, pose: 'walk', ease: 'in' })
  s.cue('bump')
  cat.to(0.2, { x: zone.right - 48, y: from.y, pose: 'dizzy', ease: 'out' }).wait(0.75, { pose: 'dizzy', sways: 1.5, swing: 5 })
  homeAgain(s)
  putBack(s)
}

/** An umbrella only ever comes down. */
function jumpInVain(s: Scene): void {
  const { zone, from } = s
  const go = holding(s, 'umbrella')
  const x = zone.right - 52
  s.cue('steps')
  go(0.4, { x, y: from.y, hops: 2, lift: 5, ease: 'even' })
  s.cue('hop')
  go(0.35, { y: from.y + 62, ease: 'out' })
  s.cue('glide')
  go(0.95, { y: from.y, ease: 'even', sways: 1, swing: 9 })
  s.tool.wait(0.3)
  look(s, 0.45)
  homeAgain(s)
  putBack(s)
}

/** Up the slide, and down again on her bottom. */
function slipBack(s: Scene): void {
  const { cat, tool, zone, from } = s
  const { width } = sizeOf('slide', 0)
  const foot = zone.right - width
  tool.to(LANDING, { x: zone.right - width / 2, y: from.y, flip: true })
  s.cue('place', LANDING)
  cat.wait(LANDING)
  s.cue('steps')
  cat.to(0.3, { x: foot, pose: 'walk' }).to(0.65, { x: zone.right - 42, y: from.y + 62, turn: -20, pose: 'walk', ease: 'out' })
  s.cue('slide')
  cat.wait(0.15, { pose: 'wonder' }).to(0.45, { x: foot - 8, y: from.y, turn: 0, ease: 'in', pose: 'sit' })
  cat.wait(0.55, { pose: 'dizzy' })
  homeAgain(s)
  putBack(s)
}

/** Every tool lets the rain through: where she is on it, and how she gets there. */
const PERCH: Partial<Record<Tool, { dx: number; dy: number; pose: Pose }>> = {
  boat: { dx: 0, dy: SEAT, pose: 'sit' },
  ring: { dx: 0, dy: SEAT, pose: 'sit' },
  bridge: { dx: 0, dy: 28, pose: 'stand' },
  stairs: { dx: -40, dy: 26, pose: 'stand' },
  slide: { dx: 46, dy: 4, pose: 'sit' },
}

function getWet(s: Scene, tool: Tool): void {
  const { cat, from, middle } = s
  const { dx, dy, pose } = PERCH[tool] ?? { dx: 0, dy: 0, pose: 'stand' }
  if (dy === SEAT) s.front()
  s.tool.to(LANDING, { x: middle, y: from.y - 2 })
  s.cue('place', LANDING)
  cat.wait(LANDING)
  s.cue('steps')
  cat.to(0.35, { x: along(from.x, middle, 0.45), pose: 'walk' })
  s.cue('hop')
  cat.to(0.35, { x: middle + dx, y: from.y + dy, hops: 1, lift: 26, ease: 'even', pose: 'joy' })
  s.cue('wet')
  cat.wait(0.3, { pose }).wait(0.35, { pose: 'wonder' })
  homeAgain(s)
  s.cue('shake')
  cat.wait(0.75, { pose: 'wet', sways: 5, swing: 7 }).wait(0.05, { pose: 'stand' })
  putBack(s)
}

/** A bridge with nothing on the other side. */
function teeter(s: Scene): void {
  const { cat, tool, zone, from } = s
  const half = sizeOf('bridge', zone.right - zone.left).width / 2
  const x = zone.left + half - 40
  tool.to(LANDING, { x, y: from.y - 5 })
  s.cue('place', LANDING)
  cat.wait(LANDING)
  s.cue('steps')
  cat.to(0.35, { x: zone.left - 4, pose: 'walk' })
  tool.until(cat.end)
  s.cue('teeter')
  cat.to(1, { sways: 3, swing: 10, pose: 'wonder' })
  tool.to(1, { turn: 9, sways: 3, swing: 4 })
  s.cue('hop')
  cat.to(0.4, { ...from, hops: 1, lift: 30, ease: 'even', pose: 'joy' })
  look(s, 0.35)
  putBack(s)
}

/** Out of the hole again, higher than she went in. */
function bounceOut(s: Scene): void {
  const { cat, tool, from } = s
  cat.wait(0.2)
  tool.until(cat.end)
  s.cue('boing')
  cat.to(0.75, { ...from, turn: 0, hops: 1, lift: 170, ease: 'even', pose: 'joy' })
  cat.wait(0.6, { pose: 'dizzy', sways: 1, swing: 5 }).wait(0.05, { pose: 'stand' })
  putBack(s)
}

function fallIn(s: Scene, tool: Tool): void {
  const { cat, tool: thing, from, middle } = s
  const seated = tool === 'boat' || tool === 'ring'
  if (seated) s.front()
  const top = { boat: SEAT, ring: SEAT, stairs: 30, slide: 30 }[tool as string] ?? 0
  const y = from.y - 34
  thing.to(LANDING, { x: middle, y })
  s.cue('place', LANDING)
  cat.wait(LANDING)
  s.cue('hop')
  cat.to(0.35, { x: middle, y: y + top, hops: 1, lift: 56, ease: 'even', pose: 'joy' }).wait(0.15, { pose: seated ? 'sit' : 'wonder' })
  thing.until(cat.end)
  s.cue('shrink')
  cat.to(0.5, { y: ABYSS, ease: 'in' })
  thing.to(0.5, { y: ABYSS - top, ease: 'in' })
  bounceOut(s)
}

function glideIn(s: Scene): void {
  const { zone, from, middle } = s
  const go = holding(s, 'umbrella')
  s.cue('steps')
  go(0.35, { x: zone.left - 4, y: from.y, hops: 2, lift: 5, ease: 'even' })
  go(0.25, { x: middle, y: from.y + 20, ease: 'out' })
  s.cue('glide')
  go(0.85, { y: ABYSS, ease: 'in', sways: 1, swing: 10 })
  bounceOut(s)
}

/** The beanstalk knows one way only. */
function upAndDown(s: Scene): void {
  const { cat, tool, from, zone } = s
  const wet = zone.place === 'rain'
  const x = wet ? s.middle : from.x + 18
  grow(s, x, from.y)
  if (wet) s.cue('wet')
  look(s, 0.45)
  tool.until(cat.end)
  s.cue('shrink')
  cat.to(0.5, { y: from.y + POT_RIM, pose: 'wonder' })
  tool.to(0.5, { grow: 0 })
  s.cue('hop')
  cat.to(0.4, { ...from, hops: 1, lift: 30, ease: 'even', pose: 'stand' })
  if (wet) {
    s.cue('shake')
    cat.wait(0.6, { pose: 'wet', sways: 4, swing: 7 }).wait(0.05, { pose: 'stand' })
  }
  putBack(s)
}

function cross(s: Scene, place: Place, tool: Tool): void {
  if (tool === 'balloon') return fly(s)
  if (tool === 'sprout') return climb(s)
  if (tool === 'stairs') return takeStairs(s)
  if (tool === 'slide') return slideDown(s)
  if (tool === 'bridge') return walkOver(s)
  if (place === 'rain') return walkInTheRain(s)
  if (place === 'drop') return glideDown(s)
  return sail(s, tool)
}

function slip(s: Scene, place: Place, tool: Tool): void {
  if (tool === 'sprout') return upAndDown(s)
  if (place === 'rain') return getWet(s, tool)
  if (place === 'hole') return tool === 'umbrella' ? glideIn(s) : fallIn(s, tool)
  if (place === 'river') return tool === 'slide' ? slideIntoWater(s) : sink(s)
  if (tool === 'boat' || tool === 'ring') return strand(s, place === 'cliff' ? s.zone.left + 20 : s.from.x + 8)
  if (place === 'drop') return teeter(s)
  if (tool === 'bridge') return bump(s)
  return tool === 'umbrella' ? jumpInVain(s) : slipBack(s)
}

const SMALL_ON_SHELF = 0.8

/** One tool at the place with this number. */
export function actFor(layout: Layout, at: number, tool: Tool): Act {
  const zone = layout.zones[at]
  const from = layout.stops[at]
  const to = layout.stops[at + 1]
  const cues: Cue[] = []
  let front = false
  let photo = 0
  const cat = new Track(from)
  // Where there is no shelf (the album), it comes from above.
  const thing = new Track({ x: (zone.left + zone.right) / 2, y: from.y + 200, scale: SMALL_ON_SHELF, shelf: true })
  thing.keys[0].seen = 1
  const scene: Scene = {
    cat, tool: thing, zone, from, to, middle: (zone.left + zone.right) / 2,
    cue: (sound, when = cat.end) => cues.push({ at: when, sound }),
    front: () => {
      front = true
    },
    photo: (when) => {
      photo = when
    },
  }
  if (fits(tool, zone.place)) cross(scene, zone.place, tool)
  else slip(scene, zone.place, tool)
  // Full size as soon as it is in place, and small again on the shelf.
  for (const key of thing.keys) key.scale = key.shelf ? SMALL_ON_SHELF : 1
  return { cat, tool: thing, front, cues, seconds: Math.max(cat.end, thing.end), photo }
}

/** She comes in from the left. */
export function enterAct({ stops }: Layout): { cat: Track; cues: Cue[]; seconds: number } {
  const cat = new Track({ x: stops[0].x - 130, y: stops[0].y, pose: 'walk' }).to(0.9, { x: stops[0].x, pose: 'walk', ease: 'out' }).wait(0.05, { pose: 'stand' })
  return { cat, cues: [{ at: 0.05, sound: 'steps' }], seconds: cat.end }
}

/** And goes out to the right, after she has been glad for so long. */
export function leaveAct({ stops, width }: Layout, glad = 0): { cat: Track; cues: Cue[]; seconds: number } {
  const cat = new Track({ ...stops[stops.length - 1], pose: glad > 0 ? 'joy' : 'walk' }).wait(glad, { pose: 'joy', hops: 2, lift: 14 }).to(0.7, { x: width + 90, pose: 'walk', ease: 'in' })
  return { cat, cues: [{ at: glad, sound: 'steps' }], seconds: cat.end }
}

/** Back before the first place. The tool that is needed farther on shows itself on the way. */
export function returnAct(layout: Layout, tool: Tool): { cat: Track; tool: Track; cues: Cue[]; seconds: number } {
  const [first, second] = layout.stops
  const { left, right, from } = layout.zones[0]
  const cat = new Track(second).wait(0.7, { pose: 'wonder', flip: true })
  // A balloon that has flown away comes down again for it.
  const thing = tool === 'balloon' ? new Track({ x: (left + right) / 2, y: from + 330, seen: 0 }).to(0.7, { y: from + 90, seen: 1 }) : new Track(actFor(layout, 0, tool).tool.keys.at(-1)!).until(0.7)
  const cues: Cue[] = [{ at: 0, sound: 'wonder' }, { at: 0.7, sound: 'glow' }, { at: 1.5, sound: 'back' }]
  thing.to(0.4, { scale: 1.3, hops: 1, lift: 24 }).to(0.4, { scale: 1, turn: 0 }).to(0.5, { shelf: true, scale: SMALL_ON_SHELF, grow: 0, flip: false, ease: 'in' })
  cat.wait(0.8, { pose: 'wonder' }).to(0.9, { ...first, hops: 2, lift: 60, ease: 'even', flip: true, pose: 'joy' }).wait(0.05, { flip: false, pose: 'stand' })
  return { cat, tool: thing, cues, seconds: cat.end }
}
