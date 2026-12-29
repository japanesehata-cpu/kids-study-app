// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import App from '../../App'

// jsdom plays nothing, and measures nothing.
vi.mock('../../lib/tts', async (original) => ({ ...(await original<typeof import('../../lib/tts')>()), speak: vi.fn(async () => {}), speakSequence: vi.fn(async () => {}) }))
vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })

beforeEach(() => {
  // See progressLoad.test.ts: Node's own localStorage shadows jsdom's.
  const data = new Map<string, string>()
  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    value: {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
      removeItem: (k: string) => void data.delete(k),
    },
  })
})
afterEach(cleanup)

const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const names = () => [...document.querySelectorAll('.pick-label')].map((e) => e.textContent)
const inQuiz = () => !!document.querySelector('.quiz-card')
const chosenAge = () => document.querySelector('.age-tab.active')?.textContent

it('starts at 5・6さい, shows fewer games to a younger child, and remembers the age of each card', () => {
  render(<App />)
  press(/ろんり/)
  expect(chosenAge()).toBe('5・6さい')
  expect(names()).toEqual(['なかまはずれ', 'つぎは なに', 'くらべる', 'はんたい', 'すうどく'])
  press('3・4さい')
  expect(names()).toEqual(['なかまはずれ', 'つぎは なに'])
  press('ホームへ')
  press(/もじ/)
  expect(chosenAge()).toBe('5・6さい')
  expect(names()).toHaveLength(9)
  cleanup()
  render(<App />)
  press(/ろんり/)
  expect(chosenAge()).toBe('3・4さい')
})

it('a picture starts the quiz, which has no age buttons of its own', () => {
  render(<App />)
  press(/たしざん/)
  press('けいさん')
  expect(inQuiz()).toBe(true)
  expect(chosenAge()).toBeUndefined()
})

it('a card with one game starts right away, with the ages above the question', () => {
  render(<App />)
  press(/かぞえる/)
  expect(inQuiz()).toBe(true)
  press('3・4さい')
  expect(inQuiz()).toBe(true)
  expect(chosenAge()).toBe('3・4さい')
  // Once a question has been answered, another age would throw the round away: ask first.
  fireEvent.click(document.querySelector('.choice-button')!)
  press('7・8さい')
  expect(chosenAge()).toBe('3・4さい')
  expect(screen.getByRole('status').textContent).toBe('もういちど おすと かわるよ')
  press('7・8さい')
  expect(chosenAge()).toBe('7・8さい')
})

it('goes to the pictures when the age chosen above a question has more than one game', () => {
  render(<App />)
  press(/たしざん/)
  press('3・4さい')
  press('ホームへ')
  press(/たしざん/)
  expect(inQuiz()).toBe(true)
  press('5・6さい')
  expect(names()).toEqual(['けいさん', '□の けいさん'])
  press('もどる')
  expect(document.querySelector('.category-grid')).not.toBeNull()
})
