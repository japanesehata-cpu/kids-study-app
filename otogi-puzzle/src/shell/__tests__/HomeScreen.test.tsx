// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { stubStorage } from '../../shared/__tests__/memoryStorage'
import { emptySave, loadSave, SAVE_KEY, writeSave } from '../../flower-garden/state/save'
import { S } from '../../flower-garden/view/strings'
import { App } from '../App'

const OTHERS = { 'puzzle-games:settings:v1': '{"sound":false}', 'manabi-friends:progress': '{"stars":3}' }

let stored: Map<string, string>
beforeEach(() => {
  stored = stubStorage()
  for (const [key, value] of Object.entries(OTHERS)) stored.set(key, value)
  writeSave({ ...emptySave(), lastField: 'ten', clearedFields: ['first'], seenGuides: ['basic'], garden: { total: 31, recent: [7, 10], golden: [] } })
  render(<App />)
})
afterEach(cleanup)

const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))

it('keeps everything until starting over is confirmed', () => {
  const before = stored.get(SAVE_KEY)
  press('はじめから')
  press('はじめから')
  expect(stored.get(SAVE_KEY)).toBe(before)
  press('やめる')
  expect(screen.queryByRole('alertdialog')).toBeNull()
  expect(stored.get(SAVE_KEY)).toBe(before)
})

it('starts over from the first field, touching nothing but the record of this game', async () => {
  press('はじめから')
  press('けして はじめる')
  await screen.findByText(S.guide[0])
  expect(loadSave()).toMatchObject({ lastField: 'first', clearedFields: [], seenGuides: [], garden: { total: 0, recent: [], golden: [] } })
  for (const [key, value] of Object.entries(OTHERS)) expect(stored.get(key)).toBe(value)
})
