// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { ErrorBoundary } from '../ErrorBoundary'

it('offers the way home after a crash', () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  let broken = true
  const Game = () => {
    if (broken) throw new Error('boom')
    return <p>home</p>
  }
  const onReset = vi.fn(() => {
    broken = false
  })
  render(
    <ErrorBoundary onReset={onReset}>
      <Game />
    </ErrorBoundary>,
  )
  fireEvent.click(screen.getByRole('button', { name: 'おうちへ' }))
  expect(onReset).toHaveBeenCalledOnce()
  expect(screen.getByText('home')).toBeTruthy()
})
