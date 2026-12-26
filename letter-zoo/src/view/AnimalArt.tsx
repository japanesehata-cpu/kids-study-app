import type { Animal } from '../rules/animals'
import { animalPicture, usePicture } from './pictures'

const EMOJI: Record<Animal, string> = {
  cat: '🐱', dog: '🐶', bee: '🐝', rabbit: '🐰', chick: '🐥', pig: '🐷', cow: '🐮', goat: '🐐', sheep: '🐑', hen: '🐔',
  bear: '🐻', deer: '🦌', fox: '🦊', owl: '🦉', panda: '🐼', crab: '🦀', duck: '🦆', frog: '🐸', seal: '🦭', penguin: '🐧',
  tiger: '🐯', zebra: '🦓', lion: '🦁', koala: '🐨',
}

/** As a `shadow` only the shape can be seen. */
export function AnimalArt({ animal, shadow = false }: { animal: Animal; shadow?: boolean }) {
  const { url, onError } = usePicture(animalPicture(animal))
  if (!url) return <span className={`animal-art animal-emoji${shadow ? ' shadow' : ''}`}>{EMOJI[animal]}</span>
  if (shadow) {
    return (
      <span className="animal-art shadow-shape" style={{ WebkitMaskImage: `url(${url})`, maskImage: `url(${url})` }}>
        {/* A mask does not tell when it cannot load. */}
        <img src={url} alt="" hidden onError={onError} />
      </span>
    )
  }
  return <img className="animal-art" src={url} alt="" draggable={false} onError={onError} />
}
