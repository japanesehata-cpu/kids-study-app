import { loadAgesJson, saveAgesJson } from '../lib/storage'
import { AGES, DEFAULT_AGE, GAMES, type Age, type Card } from './gamePicks'

/** The age last chosen on each card. */
export type ChosenAges = Partial<Record<Card, Age>>

export const ageOf = (ages: ChosenAges, card: Card): Age => ages[card] ?? DEFAULT_AGE

/** Anything unreadable or unknown is dropped, leaving that card at the default age. */
export function loadAges(): ChosenAges {
  try {
    const saved = JSON.parse(loadAgesJson() ?? '{}') as Record<string, unknown>
    return Object.fromEntries(
      Object.entries(saved ?? {}).filter(([card, age]) => card in GAMES && AGES.includes(age as Age)),
    ) as ChosenAges
  } catch {
    return {}
  }
}

export const persistAges = (ages: ChosenAges): void => saveAgesJson(JSON.stringify(ages))
