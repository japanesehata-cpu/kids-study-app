/** The one speaker drawing (スピーカーの絵): on every "listen" button and in the 見本. */
export const SPEAKER_PATH = 'M6 10v4h2.6l3.4 2.8V7.2L8.6 10zM14.3 9.4a3.6 3.6 0 0 1 0 5.2M16.4 7.4a6.4 6.4 0 0 1 0 9.2'

export function SpeakerIcon() {
  return (
    <svg className="speaker-icon" viewBox="3.6 4.6 16.8 14.8" aria-hidden="true">
      <path d={SPEAKER_PATH} />
    </svg>
  )
}
