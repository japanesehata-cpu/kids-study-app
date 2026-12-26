import { nameOf, type Animal, type Lang } from '../rules/animals'
import type { Word } from '../rules/board'
import { usePress } from '../lib/usePress'
import { AnimalArt } from './AnimalArt'
import { S } from './strings'

interface Props {
  animal: Animal
  words: Word[]
  /** Which letters may be seen before the name is found. */
  shown: (lang: Lang) => boolean[]
  look: 'animal' | 'shadow' | 'secret'
  onTap: () => void
}

/** Who is hiding, with a place for every letter of the name. */
export function AnimalCard({ animal, words, shown, look, onTap }: Props) {
  const done = words.every((w) => w.found)
  return (
    <button type="button" className={`card${done ? ' done' : ''}`} data-animal={animal} aria-label={look === 'animal' ? nameOf(animal, 'ja') : S.hidden} {...usePress(onTap)}>
      <span className="card-art">{look === 'secret' ? <span className="card-secret">?</span> : <AnimalArt animal={animal} shadow={look === 'shadow'} />}</span>
      {words.map(({ lang, found }) => {
        const letters = [...nameOf(animal, lang)]
        const seen = shown(lang)
        return (
          <span key={lang} className={`slots${found ? ' found' : ''}`} lang={lang} style={{ '--letters': letters.length } as React.CSSProperties}>
            {letters.map((letter, i) => <span key={i} className="slot">{found || seen[i] ? letter : ''}</span>)}
          </span>
        )
      })}
    </button>
  )
}
