import { motion } from 'framer-motion'
import { useEffect } from 'react'
import { BigButton } from '../lib/BigButton'
import type { Place } from '../view/MagicSoup'
import type { Ingredient } from '../rules/ingredients'
import { IconArt } from '../view/IconArt'
import { IngredientArt } from '../view/IngredientArt'
import { PotArt } from '../view/PotArt'
import { PrincessArt } from '../view/PrincessArt'
import { loadPictures, pictureUrl } from '../view/pictures'
import { S } from '../view/strings'
import { Restart } from './Restart'

const TITLE = S.app.split(' ')
const AROUND: Ingredient[] = ['carrot', 'star', 'strawberry', 'crown']

export function StartScreen({ onOpen }: { onOpen: (place: Place) => void }) {
  useEffect(loadPictures, [])
  return (
    <div className="screen start" style={{ backgroundImage: `url(${pictureUrl('kitchen')})` }}>
      <h1 aria-label={S.app}>
        <span className="start-whose">{TITLE[0]}</span>
        <span className="start-name">{[...TITLE[1]].map((letter, i) => <span key={i}>{letter}</span>)}</span>
      </h1>
      <BigButton className="start-play" label={S.play} onClick={() => onOpen('kitchen')}>
        <span className="start-scene" aria-hidden="true">
          {AROUND.map((id) => <span key={id} className="start-item"><IngredientArt id={id} /></span>)}
          <motion.span className="start-princess" animate={{ y: [0, -7, 0], rotate: [-1.2, 1.2, -1.2] }} transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}>
            <PrincessArt pose={0} />
          </motion.span>
          <span className="start-pot"><PotArt pot={[]} stirred={0} /></span>
        </span>
        <span className="start-label">{S.play}</span>
      </BigButton>
      <BigButton className="icon start-castle" label={S.castle} onClick={() => onOpen('castle')}>
        <IconArt icon="castle" />
      </BigButton>
      <Restart onStart={() => onOpen('kitchen')} />
    </div>
  )
}
