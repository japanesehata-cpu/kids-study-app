// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { stubStorage } from '../../lib/__tests__/memoryStorage'
import { SAVE_KEY, emptySave, loadSave, writeSave } from '../../state/save'
import { App } from '../App'
import { ErrorBoundary } from '../ErrorBoundary'

beforeEach(() => void stubStorage())
afterEach(cleanup)

it('tells the parents about the aim and the silent switch on the start screen', () => {
  render(<App />)
  expect(screen.getByText(/マナーモード/)).toBeTruthy()
  expect(screen.getByText(/きまりを みつけて/)).toBeTruthy()
  expect(screen.getByText(/じぶんで きまりを つくって/)).toBeTruthy()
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
  fireEvent.click(screen.getByRole('button', { name: 'おうち' }))
  expect(screen.getByText('start')).toBeTruthy()
})

describe('starting over', () => {
  const OTHERS = { 'sound-parade:settings:v1': '{"sound":false}', 'manabi-friends:progress:v1': '{"addition":{"level":3}}' }
  let stored: Map<string, string>
  beforeEach(() => {
    stored = stubStorage()
    for (const [key, value] of Object.entries(OTHERS)) stored.set(key, value)
    writeSave({ ...emptySave(), parades: 9, songs: [[{ friend: 'bear', instrument: 'drum', count: 2 }]] })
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
    expect(loadSave()).toMatchObject({ parades: 0, step: 0, songs: [] })
    for (const [key, value] of Object.entries(OTHERS)) expect(stored.get(key)).toBe(value)
  })
})
