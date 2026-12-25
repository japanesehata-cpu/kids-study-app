// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { stubStorage } from '../../lib/__tests__/memoryStorage'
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
