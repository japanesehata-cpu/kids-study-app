import { expect, it } from 'vitest'
import { PICTURES } from '../pictures'

const files = Object.keys(import.meta.glob('../../../public/**/*', { query: '?url' })).map((file) => file.replace('../../../public/', ''))

it('has every picture, and none too many', () => {
  expect(files.sort()).toEqual([...PICTURES.map((name) => `images/${name}.webp`), 'icon.png'].sort())
})
