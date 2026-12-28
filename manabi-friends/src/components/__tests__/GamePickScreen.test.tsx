// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import App from '../../App'

// jsdom measures nothing.
vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })

afterEach(cleanup)

const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const pictures = () => document.querySelectorAll('.pick-grid .pick-card').length

it('opens もじ straight onto its pictures, switches script by tab, and remembers the last one', () => {
  render(<App />)
  press(/もじ/)
  expect(pictures()).toBe(6)
  press('カタカナ')
  expect(pictures()).toBe(7)
  expect(screen.getByRole('button', { name: 'カタカナ' }).getAttribute('aria-pressed')).toBe('true')
  press('ホームへ')
  press(/もじ/)
  expect(pictures()).toBe(7)
})

it('switches かんじ by school year', () => {
  render(<App />)
  press(/かんじ/)
  const grade1 = document.querySelector('.pick-grid')!.innerHTML
  press('2ねんせい')
  expect(document.querySelector('.pick-grid')!.innerHTML).not.toBe(grade1)
})
