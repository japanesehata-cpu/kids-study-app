import { useLayoutEffect, useRef, type ReactNode } from 'react'
import type { Category } from '../domain/types'
import { CharacterIntroButton } from './characters/CharacterIntroButton'

/** The 問題文の欄 itself. Its height is fixed (so answering never moves what's below), but how
 * many lines the prompt or the wrong-answer reply wraps to depends on the phone — a fixed
 * font size fitted on one size still got clipped on another (iPhone 393×852). So after each
 * render this shrinks the text step by step (--head-fit) until everything fits. */
export function QuizHead({ children, fitKey }: { children: ReactNode; fitKey: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const fit = () => {
      let scale = 1
      el.style.setProperty('--head-fit', '1')
      while (el.scrollHeight > el.clientHeight && scale > 0.6) {
        scale = Math.round((scale - 0.05) * 100) / 100
        el.style.setProperty('--head-fit', String(scale))
      }
    }
    fit()
    // Re-fit only when something outside this fitting changes the size: the mascot image
    // finishing loading, or the window resizing. (A ResizeObserver on the content would also
    // fire on the resizes fit() itself causes, and loop forever.)
    el.addEventListener('load', fit, true)
    window.addEventListener('resize', fit)
    return () => {
      el.removeEventListener('load', fit, true)
      window.removeEventListener('resize', fit)
    }
  }, [fitKey])
  return (
    <div ref={ref} className="quiz-head">
      {children}
    </div>
  )
}

/** The 問題文の欄 before answering: the category's character asks the question in a speech
 * bubble — the same mascot-and-bubble row the feedback replaces it with, so the slot is
 * filled both before and after answering. Tapping the character plays its introduction. */
export function QuizPrompt({
  text,
  speech,
  status,
  category,
}: {
  text: string
  speech?: ReactNode
  /** Under the text, inside the bubble: how a board is going (ハート, what's been found). */
  status?: ReactNode
  category: Category
}) {
  return (
    <div className="quiz-prompt">
      <CharacterIntroButton category={category} size={120} portraitClassName="quiz-feedback-portrait" />
      <div className="quiz-prompt-bubble">
        <p>{text}</p>
        {status}
      </div>
      {/* Beside the bubble, not under it: one row is what fits the fixed-height slot on every
          phone (stacked, the bubble's top and the button's bottom were clipped on an iPhone). */}
      {speech && <div className="quiz-prompt-speaker">{speech}</div>}
    </div>
  )
}
