// @vitest-environment jsdom
import { expect, it } from 'vitest'
import { lockPage } from '../lockPage'

it.each(['touchmove', 'gesturestart', 'contextmenu', 'dragstart', 'selectstart'])('blocks the browser default for %s', (type) => {
  lockPage()
  const event = new Event(type, { bubbles: true, cancelable: true })
  document.body.dispatchEvent(event)
  expect(event.defaultPrevented).toBe(true)
})
