import { expect, it } from 'vitest'
import { PICTURES } from '../pictures'
import { VOICES } from '../voice'

const files = Object.keys(import.meta.glob('../../../public/**/*', { query: '?url' })).map((file) => file.replace('../../../public/', ''))

it('has every picture and every voice, and none too many', () => {
  const needed = [...PICTURES.map((name) => `images/${name}.webp`), ...VOICES.map((name) => `voice/${name}.m4a`), 'icon.png', 'voice/README.md']
  expect(files.sort()).toEqual(needed.sort())
})
