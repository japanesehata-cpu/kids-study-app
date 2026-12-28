// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import type { SpotDifferenceQuestion } from '../../domain/types'
import { generateSpotDifferenceQuestion } from '../../domain/questionGenerators/spotDifference'
import { I18nProvider } from '../../i18n/I18nContext'
import { SpotDifferenceBoard } from '../SpotDifferenceBoard'

afterEach(cleanup)

function setup(question: SpotDifferenceQuestion) {
  const onAllFound = vi.fn()
  const onFailed = vi.fn()
  const { container } = render(
    <I18nProvider>
      <SpotDifferenceBoard question={question} onAllFound={onAllFound} onFailed={onFailed} disabled={false}>
        {(status, board) => (
          <>
            {status}
            {board}
          </>
        )}
      </SpotDifferenceBoard>
    </I18nProvider>,
  )
  /** The differences of the upper picture. */
  const differences = [...container.querySelector('.spot-scene-panel')!.querySelectorAll('.spot-hit--difference')]
  const others = [...container.querySelector('.spot-scene-panel')!.querySelectorAll('.spot-hit:not(.spot-hit--difference)')]
  return { container, differences, others, onAllFound, onFailed }
}

it('keeps a difference found however often it is tapped', () => {
  const { container, differences, onAllFound } = setup(generateSpotDifferenceQuestion(1))
  expect(differences).toHaveLength(2)
  fireEvent.click(differences[0])
  fireEvent.click(differences[0])
  fireEvent.click(differences[0])
  // Ringed in both pictures.
  expect(container.querySelectorAll('.spot-found-ring')).toHaveLength(2)
  expect(onAllFound).not.toHaveBeenCalled()
  fireEvent.click(differences[1])
  expect(onAllFound).toHaveBeenCalledTimes(1)
})

it('shows the same picture twice, except where they differ', () => {
  const question = generateSpotDifferenceQuestion(5)
  const { container } = setup(question)
  const [top, bottom] = [...container.querySelectorAll('.spot-scene')].map(
    (scene) => new Set([...scene.querySelectorAll('img')].map((img) => img.getAttribute('src')!.replace(/^.*\/(.*)\.webp$/, '$1'))),
  )
  const differing = [...new Set([...top, ...bottom])].filter((id) => top.has(id) !== bottom.has(id))
  expect(differing.sort()).toEqual([...question.differences].sort())
})

it('counts a tap on anything else as a mistake, and ends after three', () => {
  const { others, onFailed } = setup(generateSpotDifferenceQuestion(1))
  others.slice(0, 2).forEach((other) => fireEvent.click(other))
  expect(onFailed).not.toHaveBeenCalled()
  fireEvent.click(others[2])
  expect(onFailed).toHaveBeenCalledTimes(1)
})
