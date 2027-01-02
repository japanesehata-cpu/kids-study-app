import { COLORS, type Color } from '../rules/colors'

/** A drop in any of the colors; grey when nobody knows it yet. Drawn here and not a picture, so
 * that one shape serves them all. */
export function DropArt({ color }: { color: Color | null }) {
  const fill = color ? COLORS[color].hex : '#e4dfe6'
  const line = color ? '#6b4434' : '#c3bac8'
  return (
    <svg className="drop-art" viewBox="0 0 100 120" aria-hidden="true">
      <path d="M50 6 C60 34 92 52 92 78 A42 38 0 0 1 8 78 C8 52 40 34 50 6 Z" fill={fill} stroke={line} strokeWidth="6" strokeLinejoin="round" />
      <path d="M85 74 A35 32 0 0 1 24 97 A42 36 0 0 0 85 74 Z" fill={line} opacity="0.16" />
      <ellipse cx="33" cy="70" rx="8" ry="14" fill="#fff" opacity="0.85" transform="rotate(24 33 70)" />
    </svg>
  )
}
