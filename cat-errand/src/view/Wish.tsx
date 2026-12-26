import { FriendArt } from './FriendArt'
import { GiftArt } from './GiftArt'
import { IconArt } from './IconArt'
import { S } from './strings'
import type { Friend, Gift } from '../rules/town'

/** What the friend asks for. `asking`: the kitten has come without all of it. */
export function Wish({ friend, gifts, got, asking }: { friend: Friend; gifts: Gift[]; got: boolean[]; asking: boolean }) {
  return (
    <div className={`wish${asking ? ' asking' : ''}`} role="img" aria-label={S.wish}>
      <span className="wish-face">
        <FriendArt friend={friend} />
      </span>
      <span className="wish-bubble">
        {gifts.map((gift, i) => (
          <span key={gift} className={`wish-gift${got[i] ? ' got' : ''}`}>
            <GiftArt gift={gift} />
            {got[i] && <span className="wish-heart"><IconArt icon="heart" /></span>}
          </span>
        ))}
      </span>
    </div>
  )
}
