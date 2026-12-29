import { useEffect, useRef, useState } from 'react'
import { AGES, type Age } from '../domain/gamePicks'
import { useI18n } from '../i18n/I18nContext'
import { CONFIRM_WINDOW_MS } from './ScreenTopBar'

const LABEL = { 1: 'ageLabel1', 2: 'ageLabel2', 3: 'ageLabel3' } as const

interface AgeTabsProps {
  age: Age
  onChange: (age: Age) => void
  /** When true, another age needs a second tap to act: a quiz already under way would be lost. */
  confirm?: boolean
}

/** How hard, chosen by age — the only difficulty a child ever picks (docs/functional-design.md 3.2). */
export function AgeTabs({ age, onChange, confirm = false }: AgeTabsProps) {
  const { t } = useI18n()
  const [armed, setArmed] = useState<Age | null>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(timerRef.current), [])

  function press(next: Age) {
    if (next === age) return
    clearTimeout(timerRef.current)
    if (!confirm || armed === next) {
      setArmed(null)
      onChange(next)
      return
    }
    setArmed(next)
    timerRef.current = setTimeout(() => setArmed(null), CONFIRM_WINDOW_MS)
  }

  return (
    <div className="age-tabs">
      {AGES.map((a) => (
        <button
          key={a}
          type="button"
          className={`age-tab ${a === age ? 'active' : ''} ${a === armed ? 'is-armed' : ''}`.trim()}
          aria-pressed={a === age}
          onClick={() => press(a)}
        >
          {t(LABEL[a])}
          <small>{t('ageUnit')}</small>
        </button>
      ))}
      {armed && (
        <div className="nav-confirm-bubble" role="status">
          {t('ageChangeConfirm')}
        </div>
      )}
    </div>
  )
}
