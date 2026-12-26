// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { lookForUpdate } from '../appUpdate'

afterEach(() => {
  Reflect.deleteProperty(navigator, 'serviceWorker')
  Reflect.deleteProperty(document, 'visibilityState')
})

it('looks for a new version when the app is returned to, not when it is left', async () => {
  const update = vi.fn(() => Promise.resolve())
  Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: { getRegistration: () => Promise.resolve({ update }) } })
  const turn = async (state: string) => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: state })
    lookForUpdate()
    await Promise.resolve()
  }
  await turn('hidden')
  expect(update).not.toHaveBeenCalled()
  await turn('visible')
  expect(update).toHaveBeenCalledTimes(1)
})
