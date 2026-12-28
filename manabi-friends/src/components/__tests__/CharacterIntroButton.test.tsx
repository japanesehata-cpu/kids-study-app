// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { createInitialProgress } from '../../domain/progress'
import { I18nProvider } from '../../i18n/I18nContext'
import { speak } from '../../lib/tts'
import { MojiEntryScreen } from '../../screens/MojiEntryScreen'
import { GamePickScreen } from '../../screens/GamePickScreen'

vi.mock('../../lib/tts', async (original) => ({ ...(await original<typeof import('../../lib/tts')>()), speak: vi.fn(async () => {}) }))

afterEach(() => {
  cleanup()
  vi.mocked(speak).mockClear()
})

const tapMascot = () => fireEvent.click(screen.getByRole('button', { name: 'タップして じこしょうかいを きこう' }))
const noop = () => {}

it.each([
  ['hiragana', 'self-intro-yui', 'ひらがな'],
  ['katakana', 'self-intro-peko2', 'カタカナ'],
  ['alphabet', 'self-intro-aru2', 'こもじ'],
] as const)('%s: the mascot introduces itself with the recording for that script', (script, recording, word) => {
  render(<I18nProvider><GamePickScreen subject={script} progress={createInitialProgress()} onPick={noop} onChangeGrade={noop} onBack={noop} onHome={noop} /></I18nProvider>)
  expect(speak).not.toHaveBeenCalled()
  tapMascot()
  expect(speak).toHaveBeenCalledTimes(1)
  const [text, lang, , cacheKey] = vi.mocked(speak).mock.calls[0]
  expect(text).toContain(word)
  expect([lang, cacheKey]).toEqual(['ja-JP', recording])
})

it('introduces yui on the screen where the script is chosen', () => {
  render(<I18nProvider><MojiEntryScreen onSelect={noop} onBack={noop} onHome={noop} /></I18nProvider>)
  tapMascot()
  expect(vi.mocked(speak).mock.calls[0][3]).toBe('self-intro-yui')
})
