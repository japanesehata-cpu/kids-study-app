import type { CakeColor, ToppingId } from '../rules/cake'
import type { Treat } from '../rules/treats'
import { PictureArt } from './PictureArt'
import { usePicture } from './pictures'

const TREAT_EMOJI: Record<Treat, string> = { strawberry: '🍓', lemon: '🍋', cookie: '🍪', jelly: '🍮', ice: '🍦' }
const TOPPING_EMOJI: Record<ToppingId, string> = {
  strawberry: '🍓', grape: '🍇', star: '⭐', flower: '🌸', heart: '💗', ribbon: '🎀', crown: '👑', rainbow: '🌈',
}

export const TreatArt = ({ treat }: { treat: Treat }) => <PictureArt name={treat} emoji={TREAT_EMOJI[treat]} />
export const ToppingArt = ({ id }: { id: ToppingId }) => <PictureArt name={id === 'heart' ? 'icon-heart' : id} emoji={TOPPING_EMOJI[id]} />

/** Up to three in a row, so that even the stand-in can be counted. */
const FINGER_SPOTS = [[50], [28, 72], [18, 50, 82]]

/** As many fingers as the number: the only way the game writes one. */
export function HandArt({ count }: { count: number }) {
  const { url, onError } = usePicture(`hand-${count}`)
  if (url) return <img className="picture" src={url} alt="" draggable={false} onError={onError} />
  const rows = count > 3 ? [3, count - 3] : [count]
  return (
    <svg className="picture" viewBox="0 0 100 100" aria-hidden="true" fontSize={30} textAnchor="middle" dominantBaseline="middle">
      {rows.flatMap((fingers, row) =>
        FINGER_SPOTS[fingers - 1].map((x) => <text key={`${row}-${x}`} x={x} y={rows.length === 1 ? 52 : 30 + row * 42}>👆</text>),
      )}
    </svg>
  )
}

export const PlateArt = () => <PictureArt name="plate" emoji="" className="plate-art" />
export const BirdArt = () => <PictureArt name="bird" emoji="🐦" />
export const CakeBase = ({ color }: { color: CakeColor }) => <PictureArt name={`cake-${color}`} emoji="🎂" />

/** ココ, who gives the party. */
export function PrincessArt({ joy = false }: { joy?: boolean }) {
  return (
    <span className="princess-art">
      {/* Both are there from the start: a picture swapped in later could flicker. */}
      {['princess', 'princess-joy'].map((name, i) => (
        <span key={name} style={{ opacity: (i === 1) === joy ? 1 : 0 }}>
          <PictureArt name={name} emoji="👸" />
        </span>
      ))}
    </span>
  )
}
