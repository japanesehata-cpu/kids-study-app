import { useMemo } from 'react'
import type { Category } from '../domain/types'
import { characterThemes } from './characters/characterThemes'

/* A few soft hearts and soap bubbles drifting up behind every screen — slow (20-34s per
 * trip) and faint, so it reads as "the room is alive" without ever pulling the eye from a
 * question. Inside a category the room takes its mascot's color, and some bubbles carry a
 * picture that belongs there. Pure CSS transforms (GPU-composited), behind FitToViewport,
 * ignores taps. */

const COUNT = 9

/** Two small pictures per category, drifting in its room's bubbles. */
const ROOM_PICTURES: Record<Category, [string, string]> = {
  addition: ['🍓', '🌸'],
  subtraction: ['⭐', '☁️'],
  missingOperandAddition: ['🍓', '🌸'],
  missingOperandSubtraction: ['⭐', '☁️'],
  englishSpelling: ['🌍', '🎈'],
  englishListening: ['🌍', '🎈'],
  englishSentence: ['🌍', '🎈'],
  logic: ['🧩', '🌰'],
  sudoku: ['🧩', '🌰'],
  hiragana: ['✏️', '🖍️'],
  katakana: ['✏️', '🖍️'],
  alphabet: ['✏️', '🖍️'],
  kanji: ['🖌️', '📖'],
  kanji2: ['🖌️', '📖'],
  clock: ['☀️', '🌙'],
  spotDifference: ['🍀', '🐞'],
  counting: ['🧸', '🎈'],
  money: ['🍪', '🍩'],
  shapes: ['🧱', '🪁'],
}

export function FloatingBackdrop({ category }: { category: Category | null }) {
  const items = useMemo(
    () =>
      Array.from({ length: COUNT }, (_, i) => ({
        key: i,
        kind: i % 3 === 0 ? 'heart' : 'bubble',
        left: (i / COUNT) * 100 + Math.random() * (100 / COUNT),
        size: 14 + Math.random() * 22,
        duration: 20 + Math.random() * 14,
        // Negative delay: start mid-trip, so the screen isn't empty for the first 20s.
        delay: -Math.random() * 30,
        sway: 10 + Math.random() * 18,
      })),
    [],
  )
  const pictures = category && ROOM_PICTURES[category]

  return (
    <div
      className={`floating-backdrop ${category ? 'has-room' : ''}`.trim()}
      aria-hidden="true"
      style={category ? { ['--room' as string]: characterThemes[category].colorMain } : undefined}
    >
      {items.map((it) => {
        // Every other bubble holds a picture, and is bigger so the picture can be made out.
        const picture = pictures && it.kind === 'bubble' && it.key % 3 === 1 ? pictures[Math.floor(it.key / 3) % 2] : null
        const size = picture ? it.size * 0.8 + 32 : it.size
        return (
          <span
            key={it.key}
            className={`floating-item floating-${it.kind}`}
            style={{
              left: `${it.left}%`,
              width: size,
              height: size,
              fontSize: picture ? size * 0.55 : size,
              animationDuration: `${it.duration}s, ${it.duration / 4}s`,
              animationDelay: `${it.delay}s, ${it.delay}s`,
              ['--sway' as string]: `${it.sway}px`,
            }}
          >
            {it.kind === 'heart' ? '♥' : picture}
          </span>
        )
      })}
    </div>
  )
}
