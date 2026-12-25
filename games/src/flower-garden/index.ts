import { lazy } from 'react'
import type { GameEntry } from '../shared/gameTypes'
import { GuideFairyArt } from './view/PieceArt'
import { S } from './view/strings'

export const flowerGarden: GameEntry = {
  id: 'flower-garden',
  name: S.game,
  Character: GuideFairyArt,
  Game: lazy(() => import('./view/FlowerGarden')),
  extra: { start: 'garden', label: S.garden, icon: '🌷' },
}
