import { lazy } from 'react'
import type { GameEntry } from '../shared/gameTypes'
import { eraseSave } from './state/save'
import { GardenIcon } from './view/GardenIcon'
import { HomeCast } from './view/HomeCast'
import { pictureSrc } from './view/pictures'
import { S } from './view/strings'

export const flowerGarden: GameEntry = {
  id: 'flower-garden',
  name: S.game,
  Character: HomeCast,
  backdrop: pictureSrc('garden'),
  Game: lazy(() => import('./view/FlowerGarden')),
  extra: { start: 'garden', label: S.garden, Icon: GardenIcon },
  restart: { warning: S.restartWarning, erase: eraseSave },
}
