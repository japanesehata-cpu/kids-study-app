// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { stubStorage } from '../../lib/__tests__/memoryStorage'
import { App } from '../App'
import { ErrorBoundary } from '../ErrorBoundary'

beforeEach(() => void stubStorage())
afterEach(cleanup)

it('names the voice on the start screen', () => {
  render(<App />)
  expect(screen.getByText(/VOICEVOX:四国めたん/)).toBeTruthy()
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
