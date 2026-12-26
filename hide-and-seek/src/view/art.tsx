import type { Snack } from '../rules/friends'
import type { Cover } from '../rules/rounds'
import { PictureArt } from './PictureArt'

const COVER_EMOJI: Record<Cover, string> = { bush: '🌳', flowerbush: '🌸', stump: '🪵', log: '🪵', rock: '🪨', mushrooms: '🍄' }
const SNACK_EMOJI: Record<Snack, string> = { carrot: '🥕', egg: '🥚', honey: '🍯', fish: '🐟', bone: '🦴', acorn: '🌰', meat: '🍖' }

export const CoverArt = ({ cover }: { cover: Cover }) => <PictureArt name={`cover-${cover}`} emoji={COVER_EMOJI[cover]} />
export const SnackArt = ({ snack }: { snack: Snack }) => <PictureArt name={snack} emoji={SNACK_EMOJI[snack]} />
export const ClothArt = () => <PictureArt name="cloth" emoji="" />

const MOODS = { calm: 'princess', joy: 'princess-joy', count: 'princess-count' } as const
export type Mood = keyof typeof MOODS

/** ココ, who seeks. */
export function PrincessArt({ mood = 'calm' }: { mood?: Mood }) {
  return (
    <span className="princess-art">
      {/* All are there from the start: a picture swapped in later could flicker. */}
      {(Object.keys(MOODS) as Mood[]).map((m) => (
        <span key={m} style={{ opacity: m === mood ? 1 : 0 }}>
          <PictureArt name={MOODS[m]} emoji="👸" />
        </span>
      ))}
    </span>
  )
}
