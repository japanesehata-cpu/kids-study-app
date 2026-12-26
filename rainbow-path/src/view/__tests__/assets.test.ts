import { expect, it } from 'vitest'
import { STARS_MAX } from '../../rules/round'
import { PICTURES } from '../pictures'

const files = Object.keys(import.meta.glob('../../../public/**/*', { query: '?url' })).map((file) => file.replace('../../../public/', ''))

it('has every picture and every voice, and none too many', () => {
  const voices = Array.from({ length: STARS_MAX }, (_, i) => `voice/${i + 1}.wav`)
  const needed = [...PICTURES.map((name) => `images/${name}.webp`), ...voices, 'icon.png', 'voice/README.md']
  expect(files.sort()).toEqual(needed.sort())
})
