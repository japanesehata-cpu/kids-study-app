import { BigButton } from '../../shared/BigButton'
import { FIELD_ORDER, FIELDS } from '../rules/fields'
import type { FieldId } from '../rules/types'
import type { Save } from '../state/save'
import { FlowerArt } from './FlowerArt'
import { PieceArt } from './PieceArt'
import { S } from './strings'

export function FieldsScreen({ save, onChoose, onHome }: { save: Save; onChoose: (field: FieldId) => void; onHome: () => void }) {
  return (
    <div className="screen fields">
      <header className="title-row">
        <BigButton className="icon" label={S.home} onClick={onHome}>
          🏠
        </BigButton>
        <h1>{S.fields}</h1>
      </header>
      {FIELD_ORDER.map((field) => {
        const { targets } = FIELDS[field]
        return (
          <BigButton key={field} className={`field-card ${field}`} onClick={() => onChoose(field)}>
            <span className="field-art">
              {field === 'caterpillar' ? <PieceArt piece={{ kind: 'caterpillar', value: 3 }} /> : <FlowerArt petals={targets.at(-1)!} />}
            </span>
            <span className="field-name">
              {S.fieldNames[field]}
              <small>
                {S.target} {targets.length > 1 ? '？' : targets[0]}
              </small>
            </span>
            {save.clearedFields.includes(field) && <span className="field-cleared">🌸{S.cleared}</span>}
          </BigButton>
        )
      })}
    </div>
  )
}
