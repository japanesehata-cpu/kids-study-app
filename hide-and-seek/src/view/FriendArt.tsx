import type { CSSProperties } from 'react'
import { isSpecial, type Animal, type Friend } from '../rules/friends'
import type { Tint } from '../rules/rounds'
import { pictureUrl, usePicture } from './pictures'

/** Limbs, body, belly. */
type Colors = [string, string, string]

const COLORS: Record<Animal, Colors> = {
  rabbit: ['#ff9dc0', '#ffd3e2', '#fff6f8'],
  penguin: ['#6fb7e6', '#bfe2f7', '#ffffff'],
  chick: ['#ffce3d', '#fff0a0', '#fffbe0'],
  bear: ['#d09a68', '#edc9a0', '#fff0dc'],
  owl: ['#a98be0', '#ddcff8', '#f7f1ff'],
  squirrel: ['#e8935a', '#ffd0a8', '#fff3e4'],
  sheep: ['#ffb6cd', '#fffaf4', '#fff0f4'],
  unicorn: ['#c3a2f2', '#fdf7ff', '#ffe6f2'],
  lion: ['#f2a03d', '#ffe09a', '#fff6da'],
  kitten: ['#f7b36b', '#ffe6c4', '#fffaf0'],
  dragon: ['#5fc7ae', '#bdeedd', '#fffbd8'],
  puppy: ['#b98a63', '#f8e6cf', '#fffaf2'],
}
const TINT_COLORS: Record<Tint, Colors> = {
  pink: ['#ff9dc0', '#ffd3e2', '#fff6f8'],
  blue: ['#6fbdf0', '#c5e6fb', '#f6fcff'],
  yellow: ['#ffd23f', '#fff1a8', '#fffce8'],
  purple: ['#b18fe8', '#e0d0fb', '#faf5ff'],
  green: ['#7dcfa0', '#cdf0d6', '#f8fff4'],
  orange: ['#f7a35c', '#ffdcb6', '#fff7ec'],
}
const EMOJI: Record<Friend, string> = {
  rabbit: '🐰', penguin: '🐧', chick: '🐥', bear: '🐻', owl: '🦉', squirrel: '🐿', sheep: '🐑', unicorn: '🦄',
  lion: '🦁', kitten: '🐱', dragon: '🐲', puppy: '🐶',
  strawberryFairy: '🧚', mermaid: '🧜', sunFairy: '🧚', grapeWitch: '🧙', starWizard: '🧙', flowerFairy: '🧚',
  bubbleFairy: '🧚', rainbowQueen: '👸', smallPrincess: '👸', ballerina: '💃', angel: '👼', shoemaker: '🧝',
}

/** `shadow`: only the shape. */
export function FriendArt({ friend, tint = null, shadow = false }: { friend: Friend; tint?: Tint | null; shadow?: boolean }) {
  const { url, onError } = usePicture(`friend-${friend}`)
  return (
    <span className={`friend-art${shadow ? ' shadow' : ''}`}>
      {!url ? (
        <span className="friend-emoji">{EMOJI[friend]}</span>
      ) : (
        <>
          {!isSpecial(friend) &&
            (tint ? TINT_COLORS[tint] : COLORS[friend]).map((color, cell) => <span key={cell} style={{ ...areaMask(friend, cell), background: color }} />)}
          <img src={url} alt="" draggable={false} onError={onError} />
        </>
      )}
    </span>
  )
}

/** The whole animal, its body and its belly lie side by side in one picture, as masks. */
function areaMask(friend: Animal, cell: number): CSSProperties {
  const image = `url(${pictureUrl(`friend-${friend}-areas`)})`
  const size = '300% 100%'
  const position = `${cell * 50}% 0`
  return {
    WebkitMaskImage: image, maskImage: image,
    WebkitMaskSize: size, maskSize: size,
    WebkitMaskPosition: position, maskPosition: position,
  }
}
