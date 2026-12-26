import type { Animal } from '../rules/animals'
import { animalPicture, usePicture } from './pictures'

/** Not every animal has one of its own; the others leave a footprint. */
const EMOJI: Partial<Record<Animal, string>> = {
  cat: '🐱', dog: '🐶', rabbit: '🐰', chick: '🐥', bee: '🐝', ant: '🐜', ladybug: '🐞', mouse: '🐭', sparrow: '🐦',
  swallow: '🐦', pig: '🐷', cow: '🐮', goat: '🐐', sheep: '🐑', hen: '🐔', horse: '🐴', donkey: '🫏', alpaca: '🦙',
  crow: '🐦‍⬛', bear: '🐻', deer: '🦌', fox: '🦊', owl: '🦉', panda: '🐼', squirrel: '🐿️', raccoon: '🦝', wolf: '🐺',
  boar: '🐗', bat: '🦇', duck: '🦆', frog: '🐸', crab: '🦀', turtle: '🐢', otter: '🦦', flamingo: '🦩', carp: '🐟',
  beetle: '🪲', cricket: '🦗', spider: '🕷️', snail: '🐌', lizard: '🦎', snake: '🐍', dolphin: '🐬', whale: '🐳', shark: '🦈',
  octopus: '🐙', squid: '🦑', starfish: '⭐', jellyfish: '🪼', shrimp: '🦐', tuna: '🐟', lion: '🦁', zebra: '🦓', elephant: '🐘',
  giraffe: '🦒', hippo: '🦛', rhino: '🦏', camel: '🐫', tiger: '🐯', koala: '🐨', monkey: '🐵', gorilla: '🦍', crocodile: '🐊',
  parrot: '🦜', sloth: '🦥', eagle: '🦅', hawk: '🦅', pigeon: '🕊️', badger: '🦡', skunk: '🦨', porcupine: '🦔', llama: '🦙',
  penguin: '🐧', seal: '🦭', reindeer: '🦌', moose: '🫎', yak: '🐃', seagull: '🐦', bison: '🦬', beluga: '🐳',
}

/** As a `shadow` only the shape can be seen. */
export function AnimalArt({ animal, shadow = false }: { animal: Animal; shadow?: boolean }) {
  const { url, onError } = usePicture(animalPicture(animal))
  if (!url) return <span className={`animal-art animal-emoji${shadow ? ' shadow' : ''}`}>{EMOJI[animal] ?? '🐾'}</span>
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
