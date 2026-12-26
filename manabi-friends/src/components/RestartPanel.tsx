import { useState } from 'react'
import { useI18n } from '../i18n/I18nContext'

/** Clears the learning record, after asking once more. Only on the parent-only progress screen,
 * so that a child cannot do it (docs/functional-design.md 3.10). */
export function RestartPanel({ onRestart }: { onRestart: () => void }) {
  const { t } = useI18n()
  const [asking, setAsking] = useState(false)

  return (
    <div className="card-panel restart-panel">
      <h2 className="credits-title">{t('restartTitle')}</h2>
      {asking ? (
        <div className="restart-question" role="alertdialog" aria-label={t('restartQuestion')}>
          <p>{t('restartQuestion')}</p>
          <button type="button" className="primary-button" onClick={() => setAsking(false)}>
            {t('restartCancel')}
          </button>
          <button type="button" className="secondary-button" onClick={onRestart}>
            {t('restartConfirm')}
          </button>
        </div>
      ) : (
        <>
          <p>{t('restartAbout')}</p>
          <button type="button" className="secondary-button" onClick={() => setAsking(true)}>
            {t('restartTitle')}
          </button>
        </>
      )}
    </div>
  )
}
