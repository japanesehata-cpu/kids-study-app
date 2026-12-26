import type { Gift } from '../rules/town'
import { PictureArt } from './PictureArt'

/* Shown when a picture cannot be loaded (docs/architecture.md 5). */
const EMOJI: Record<Gift, string> = {
  carrot: '🥕', egg: '🥚', flower: '🌸', honey: '🍯', bone: '🦴', acorn: '🌰', strawberry: '🍓', ice: '🧊', yarn: '🧶', moon: '🌙', star: '⭐', grape: '🍇',
  meat: '🍖', flame: '🔥', lemon: '🍋', shoes: '👟', candy: '🍬', drop: '💧', bubble: '🫧', ribbon: '🎀', wings: '🪽', rainbow: '🌈', crown: '👑', ladle: '🥄', letter: '💌',
}

export const GiftArt = ({ gift }: { gift: Gift }) => <PictureArt name={`gift-${gift}`} emoji={EMOJI[gift]} />
