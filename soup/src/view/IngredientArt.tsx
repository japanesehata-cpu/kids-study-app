import type { ReactNode } from 'react'
import { isTreat, type Finery, type Ingredient, type Treat } from '../rules/ingredients'
import { usePicture } from './pictures'
import { RAINBOW } from './rainbow'
import { Bubble, Crown, Flower, Ribbon, Shoe, Star, Wing } from './shapes'

/* Shown when a picture cannot be loaded (docs/architecture.md 8). */

const EMOJI: Record<Treat, string> = {
  carrot: '🥕', egg: '🥚', honey: '🍯', fish: '🐟', bone: '🦴', acorn: '🌰',
  ice: '🧊', yarn: '🧶', meat: '🍖', moon: '🌙', candy: '🍭', flame: '🔥',
}

const ART: Record<Finery, ReactNode> = {
  strawberry: (
    <g strokeLinejoin="round">
      <path d="M0 40Q-36 14-30-10-24-26 0-20 24-26 30-10 36 14 0 40z" fill="#ff6f96" stroke="#d9416d" strokeWidth={3} />
      <path d="M0-18Q-20-10-24-22-10-24-8-28L0-40 8-28Q10-24 24-22 20-10 0-18z" fill="#86cf86" stroke="#4f9f56" strokeWidth={2.5} />
      <g fill="#fff3b8">
        {[[-14, -2], [0, -4], [14, -2], [-9, 11], [9, 11], [0, 23]].map(([cx, cy]) => (
          <ellipse key={`${cx}${cy}`} cx={cx} cy={cy} rx={2} ry={3.2} />
        ))}
      </g>
    </g>
  ),
  drop: (
    <g>
      <path d="M0-40Q32-2 28 14 24 38 0 38-24 38-28 14-32-2 0-40z" fill="#7ccdf8" stroke="#3f9ed6" strokeWidth={3} strokeLinejoin="round" />
      <path d="M-15 12Q-14 25-3 27" stroke="#fff" strokeWidth={6} strokeLinecap="round" fill="none" />
    </g>
  ),
  lemon: (
    <g transform="rotate(-22)">
      <path d="M-42 0Q-34-6-30-12-14-30 8-27 26-24 33-9 38-4 42 0 38 4 33 9 26 24 8 27-14 30-30 12-34 6-42 0z" fill="#ffe04f" stroke="#d9ab1c" strokeWidth={3} strokeLinejoin="round" />
      <path d="M-16-12Q-6-18 6-17" stroke="#fff" strokeWidth={5} strokeLinecap="round" fill="none" />
    </g>
  ),
  grape: (
    <g stroke="#7a4fc4" strokeWidth={2.5} fill="#b48ef0">
      <path d="M0-26Q2-38 12-40" stroke="#6b9c4a" strokeWidth={5} strokeLinecap="round" fill="none" />
      {[[-21, -14], [0, -17], [21, -14], [-11, 3], [11, 3], [0, 21]].map(([cx, cy]) => (
        <g key={`${cx}${cy}`}>
          <circle cx={cx} cy={cy} r={12.5} />
          <circle cx={cx - 4} cy={cy - 4} r={3} fill="#fff" stroke="none" />
        </g>
      ))}
    </g>
  ),
  star: <g transform="scale(4)"><Star /></g>,
  flower: <g transform="scale(3.6)"><Flower /></g>,
  bubble: (
    <g>
      <g transform="translate(-8 6) scale(3)"><Bubble /></g>
      <g transform="translate(25 -23) scale(1.5)"><Bubble /></g>
      <g transform="translate(29 13) scale(1)"><Bubble /></g>
    </g>
  ),
  rainbow: (
    <g fill="none" strokeWidth={7}>
      {RAINBOW.map((color, i) => (
        <path key={color} d={`M${-38 + i * 7} 22a${38 - i * 7} ${38 - i * 7} 0 0 1 ${76 - i * 14} 0`} stroke={color} />
      ))}
      <g fill="#fff" stroke="#b5d3e6" strokeWidth={2}>
        <path d="M-44 28a8 8 0 0 1 6-12 10 10 0 0 1 18 0 8 8 0 0 1 4 12zM16 28a8 8 0 0 1 4-12 10 10 0 0 1 18 0 8 8 0 0 1 6 12z" />
      </g>
    </g>
  ),
  crown: <g transform="translate(0 3) scale(1.4)"><Crown /></g>,
  ribbon: <g transform="translate(0 -5) scale(1.5)"><Ribbon /></g>,
  wings: (
    <g transform="translate(0 10) scale(.8)">
      <Wing />
      <g transform="scale(-1 1)"><Wing /></g>
    </g>
  ),
  shoes: (
    <g>
      <g transform="translate(-22 3) rotate(-6) scale(1.25)"><Shoe /></g>
      <g transform="translate(22 3) rotate(6) scale(1.25)"><Shoe /></g>
    </g>
  ),
}

export function IngredientArt({ id }: { id: Ingredient }) {
  const { url, onError } = usePicture(id)
  if (url) return <img className="soup-ingredient" src={url} alt="" draggable={false} onError={onError} />
  return (
    <svg className="soup-ingredient" viewBox="-48 -48 96 96" aria-hidden="true">
      {isTreat(id) ? <text fontSize={70} textAnchor="middle" dominantBaseline="central">{EMOJI[id]}</text> : ART[id]}
    </svg>
  )
}
