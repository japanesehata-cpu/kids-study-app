// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { I18nProvider } from '../../i18n/I18nContext'
import { RestartPanel } from '../RestartPanel'

afterEach(cleanup)

const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))

it('clears the record only after asking once more', () => {
  const onRestart = vi.fn()
  render(
    <I18nProvider>
      <RestartPanel onRestart={onRestart} />
    </I18nProvider>,
  )
  press('はじめから')
  press('やめる')
  expect(screen.queryByRole('alertdialog')).toBeNull()
  press('はじめから')
  expect(onRestart).not.toHaveBeenCalled()
  press('消して はじめる')
  expect(onRestart).toHaveBeenCalledTimes(1)
})
