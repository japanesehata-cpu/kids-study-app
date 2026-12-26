import type { TurnRound } from '../rules/round'
import { PictureArt } from './PictureArt'
import { PieceArt } from './PieceArt'
import { S } from './strings'

export function TurnBoard({ round, hint, onTurn }: { round: TurnRound; hint: number | null; onTurn: (cell: number) => void }) {
  return (
    <div className="board" style={{ gridTemplate: `repeat(${round.rows}, 1fr) / repeat(${round.cols}, 1fr)` }}>
      {round.pieces.map((piece, cell) =>
        piece ? (
          <button
            key={cell} type="button" className={`cell${hint === cell ? ' hint' : ''}`} data-cell={cell} aria-label={S.piece}
            // At once, and for every finger by itself: a resting palm must not hold the others up.
            onPointerDown={() => onTurn(cell)}
            onClick={(e) => e.detail === 0 && onTurn(cell)}
          >
            <PieceArt shape={piece.shape} turn={piece.turn} />
          </button>
        ) : (
          <span key={cell} className="cell cloud"><PictureArt name="cloud" emoji="☁️" /></span>
        ),
      )}
    </div>
  )
}
