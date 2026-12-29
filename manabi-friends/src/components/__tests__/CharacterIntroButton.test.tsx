// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { I18nProvider } from '../../i18n/I18nContext'
import { speak } from '../../lib/tts'
import { CharacterIntroButton } from '../characters/CharacterIntroButton'

vi.mock('../../lib/tts', async (original) => ({ ...(await original<typeof import('../../lib/tts')>()), speak: vi.fn(async () => {}) }))

afterEach(() => {
  cleanup()
  vi.mocked(speak).mockClear()
})

const tapMascot = () => fireEvent.click(screen.getByRole('button', { name: 'タップして じこしょうかいを きこう' }))

it.each([
  ['hiragana', 'self-intro-yui', 'ひらがな'],
  ['katakana', 'self-intro-peko2', 'カタカナ'],
  ['alphabet', 'self-intro-aru2', 'こもじ'],
] as const)('%s: the mascot introduces itself with the recording for that script', (script, recording, word) => {
  render(<I18nProvider><CharacterIntroButton category={script} size={92} /></I18nProvider>)
  expect(speak).not.toHaveBeenCalled()
  tapMascot()
  expect(speak).toHaveBeenCalledTimes(1)
  const [text, lang, , cacheKey] = vi.mocked(speak).mock.calls[0]
  expect(text).toContain(word)
  expect([lang, cacheKey]).toEqual(['ja-JP', recording])
})
