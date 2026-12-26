import { useState } from 'react'
import { BigButton } from '../lib/BigButton'
import { eraseSave } from '../state/save'
import { S } from '../view/strings'

/** For the parents: forgets the record and starts the game as on the very first day, but only
 * after asking (docs/functional-design.md 3.10). */
export function Restart({ onStart }: { onStart: () => void }) {
  const [asking, setAsking] = useState(false)
  return (
    <>
      <BigButton className="start-restart" onClick={() => setAsking(true)}>
        {S.restart}
      </BigButton>
      {asking && (
        <div className="overlay">
          <div className="panel" role="alertdialog" aria-label={S.restartQuestion}>
            <p className="big">{S.restartQuestion}</p>
            <p>{S.restartWarning}</p>
            <BigButton className="main" onClick={() => setAsking(false)}>
              {S.restartCancel}
            </BigButton>
            <BigButton
              onClick={() => {
                eraseSave()
                onStart()
              }}
            >
              {S.restartConfirm}
            </BigButton>
          </div>
        </div>
      )}
    </>
  )
}
