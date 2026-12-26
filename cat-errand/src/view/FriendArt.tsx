import type { CSSProperties } from 'react'
import { isSpecial, type Animal, type Friend } from '../rules/town'
import { pictureUrl, usePicture } from './pictures'

/** Limbs, body, belly. */
const COLORS: Record<Animal, [string, string, string]> = {
  rabbit: ['#ff9dc0', '#ffd3e2', '#fff6f8'],
  penguin: ['#6fb7e6', '#bfe2f7', '#ffffff'],
  chick: ['#ffce3d', '#fff0a0', '#fffbe0'],
  bear: ['#d09a68', '#edc9a0', '#fff0dc'],
  owl: ['#a98be0', '#ddcff8', '#f7f1ff'],
  squirrel: ['#e8935a', '#ffd0a8', '#fff3e4'],
  sheep: ['#ffb6cd', '#fffaf4', '#fff0f4'],
  lion: ['#f2a03d', '#ffe09a', '#fff6da'],
  unicorn: ['#c3a2f2', '#fdf7ff', '#ffe6f2'],
  dragon: ['#5fc7ae', '#bdeedd', '#fffbd8'],
  puppy: ['#b98a63', '#f8e6cf', '#fffaf2'],
}
const EMOJI: Record<Friend, string> = {
  rabbit: '🐰', penguin: '🐧', chick: '🐥', bear: '🐻', owl: '🦉', squirrel: '🐿', sheep: '🐑', lion: '🦁', unicorn: '🦄', dragon: '🐲', puppy: '🐶',
  strawberryFairy: '🧚', sunFairy: '🧚', grapeWitch: '🧙', starWizard: '🧙', flowerFairy: '🧚', bubbleFairy: '🧚', rainbowQueen: '👸', smallPrincess: '👸', angel: '👼',
  mermaid: '🧜', ballerina: '💃', shoemaker: '🧝', coco: '👩‍🍳',
}

export function FriendArt({ friend }: { friend: Friend }) {
  const { url, onError } = usePicture(`friend-${friend}`)
  return (
    <span className="friend-art">
      <span className="friend-frame">
        {!url ? (
          <span className="friend-emoji">{EMOJI[friend]}</span>
        ) : (
          <>
            {!isSpecial(friend) && COLORS[friend].map((color, cell) => <span key={cell} style={{ ...areaMask(friend, cell), background: color }} />)}
            <img src={url} alt="" draggable={false} onError={onError} />
          </>
        )}
      </span>
    </span>
  )
}

/** The whole animal, its body and its belly lie side by side in one picture, as masks. */
function areaMask(friend: Animal, cell: number): CSSProperties {
  const image = `url(${pictureUrl(`friend-${friend}-areas`)})`
  const size = '300% 100%'
  const position = `${cell * 50}% 0`
  return { WebkitMaskImage: image, maskImage: image, WebkitMaskSize: size, maskSize: size, WebkitMaskPosition: position, maskPosition: position }
}
