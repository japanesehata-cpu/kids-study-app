// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { watchForUpdates } from '../appUpdate'

afterEach(() => {
  Reflect.deleteProperty(navigator, 'serviceWorker')
  Reflect.deleteProperty(document, 'visibilityState')
})

it('looks for a new version whenever the app is returned to', async () => {
  const update = vi.fn(() => Promise.resolve())
  const worker = Object.assign(new EventTarget(), { controller: null, getRegistration: () => Promise.resolve({ update }) })
  Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: worker })
  watchForUpdates()

  const turn = async (state: string) => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: state })
    document.dispatchEvent(new Event('visibilitychange'))
    await Promise.resolve()
  }
  await turn('hidden')
  expect(update).not.toHaveBeenCalled()
  await turn('visible')
  expect(update).toHaveBeenCalledTimes(1)
})
