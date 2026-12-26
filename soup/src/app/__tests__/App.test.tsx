// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { stubStorage } from '../../lib/__tests__/memoryStorage'
import { SAVE_KEY, emptySave, loadSave, writeSave } from '../../state/save'
import { App } from '../App'
import { ErrorBoundary } from '../ErrorBoundary'

beforeEach(() => void stubStorage())
afterEach(cleanup)

const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))

it('is one tap away from choosing ingredients, and keeps the pot on the way out and back', () => {
  render(<App />)
  press('あそぶ')
  press('にんじん')
  press('おうち')
  press('あそぶ')
  press('ほし')
  press('リボン')
  // Three are in: the shelves are gone and the pot can be stirred.
  expect(document.querySelector('[data-phase="stir"]')).not.toBeNull()
})

it('offers the way home after a crash', () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  let broken = true
  const Broken = () => {
    if (broken) throw new Error('boom')
    return <p>start</p>
  }
  render(
    <ErrorBoundary
      onReset={() => {
        broken = false
      }}
    >
      <Broken />
    </ErrorBoundary>,
  )
  press('おうち')
  expect(screen.getByText('start')).toBeTruthy()
})

describe('starting over', () => {
  const OTHERS = { 'magic-soup:settings:v1': '{"sound":false}', 'manabi-friends:progress:v1': '{"addition":{"level":3}}' }
  let stored: Map<string, string>
  beforeEach(() => {
    stored = stubStorage()
    for (const [key, value] of Object.entries(OTHERS)) stored.set(key, value)
    writeSave({ ...emptySave(), totalFriends: 9, guideDone: true })
    render(<App />)
  })
  const pressButton = (name: string) => fireEvent.click(screen.getByRole('button', { name }))

  it('forgets nothing until it is confirmed', () => {
    const before = stored.get(SAVE_KEY)
    pressButton('はじめから')
    pressButton('はじめから')
    expect(stored.get(SAVE_KEY)).toBe(before)
    pressButton('やめる')
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(stored.get(SAVE_KEY)).toBe(before)
  })

  it('starts like the very first time, touching no other record', () => {
    pressButton('はじめから')
    pressButton('けして はじめる')
    expect(screen.queryByRole('button', { name: 'はじめから' })).toBeNull()
    expect(loadSave()).toMatchObject({ totalFriends: 0, friends: [], guideDone: false })
    for (const [key, value] of Object.entries(OTHERS)) expect(stored.get(key)).toBe(value)
  })
})
