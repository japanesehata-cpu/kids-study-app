import { expect, it } from 'vitest'
import { SOUNDS } from '../instruments'
import { PICTURES } from '../pictures'

const files = Object.keys(import.meta.glob('../../../public/**/*', { query: '?url' })).map((file) => file.replace('../../../public/', ''))

it('has every picture and every sound, and none too many', () => {
  const needed = [...PICTURES.map((name) => `images/${name}.webp`), ...SOUNDS.map((name) => `sounds/${name}.wav`), 'icon.png', 'sounds/README.md']
  expect(files.sort()).toEqual(needed.sort())
})
