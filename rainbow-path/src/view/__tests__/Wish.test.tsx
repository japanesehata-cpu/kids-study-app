// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { SAY_AFTER_MS, Wish } from '../Wish'
import { sayNumber } from '../voice'

vi.mock('../voice', () => ({ sayNumber: vi.fn() }))

beforeEach(() => void vi.useFakeTimers())
afterEach(() => {
  cleanup()
  vi.mocked(sayNumber).mockClear()
  vi.useRealTimers()
})
const wait = () => act(() => void vi.advanceTimersByTime(SAY_AFTER_MS * 3))
const bubble = () => screen.getByRole('button', { name: 'あつめる ほし 12' })

it('shows the number, says it once by itself, and again at a touch', () => {
  render(<Wish target={12} running={false} />)
  expect(bubble().textContent).toBe('12')
  expect(sayNumber).not.toHaveBeenCalled()
  wait()
  expect(vi.mocked(sayNumber).mock.calls).toEqual([[12]])
  fireEvent.click(bubble())
  expect(vi.mocked(sayNumber).mock.calls).toEqual([[12], [12]])
})

it('leaves the voice to the counting while the unicorn runs, and does not start again after', () => {
  const { rerender } = render(<Wish target={12} running={false} />)
  rerender(<Wish target={12} running />)
  wait()
  fireEvent.click(bubble())
  rerender(<Wish target={12} running={false} />)
  wait()
  expect(sayNumber).not.toHaveBeenCalled()
})
