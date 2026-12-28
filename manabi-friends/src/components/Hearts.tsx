import { useI18n } from '../i18n/I18nContext'

const HEART = 'M12 20.6C5.6 16 2.8 12.6 2.8 8.9A4.7 4.7 0 0 1 12 7.2a4.7 4.7 0 0 1 9.2 1.7c0 3.7-2.8 7.1-9.2 11.7z'

/** ハート: how many more mistakes a board allows, one emptied by each. */
export function Hearts({ wrong, max }: { wrong: number; max: number }) {
  const { t } = useI18n()
  return (
    <span className="hearts" role="img" aria-label={t('wrongCount', { count: wrong, max })}>
      {Array.from({ length: max }, (_, i) => (
        <svg key={i} viewBox="0 0 24 24" className={`heart ${i < max - wrong ? '' : 'is-lost'}`.trim()} aria-hidden="true">
          <path d={HEART} />
        </svg>
      ))}
    </span>
  )
}
