import { useState, type ReactNode } from 'react'
import type { PreviewSpec } from '../domain/gamePicks'

/** Every preview is drawn on the same 160×80 canvas, so the big 「つづき」 card and the small
 * cards show exactly the same picture at different sizes. */
const W = 160
const H = 80

// Same colours, in the same order, as the mini board's own symbols (red/blue/yellow/green).
const DOT_COLORS = ['#ff5f5f', '#5f9bff', '#ffd166', '#7ed6a5']

const PHOTO_FALLBACK: Record<string, string> = {
  dog: '🐶',
  cat: '🐱',
  rabbit: '🐰',
  banana: '🍌',
  apple: '🍎',
  grape: '🍇',
  peach: '🍑',
  carrot: '🥕',
  elephant: '🐘',
}

function Emoji({ x, y, size, faded = false, children }: { x: number; y: number; size: number; faded?: boolean; children: string }) {
  return (
    <text x={x} y={y} fontSize={size} textAnchor="middle" dominantBaseline="central" opacity={faded ? 0.25 : 1}>
      {children}
    </text>
  )
}

function Num({ x, y, size, children }: { x: number; y: number; size: number; children: string | number }) {
  return (
    <text className="preview-num" x={x} y={y} fontSize={size} textAnchor="middle" dominantBaseline="central">
      {children}
    </text>
  )
}

/** The same photo the quiz shows; an emoji stands in if it can't be loaded. */
function Photo({ id, x, y, size }: { id: string; x: number; y: number; size: number }) {
  const [failed, setFailed] = useState(false)
  if (failed) return <Emoji x={x + size / 2} y={y + size / 2} size={size * 0.8}>{PHOTO_FALLBACK[id] ?? '❔'}</Emoji>
  return (
    <image
      href={`${import.meta.env.BASE_URL}images/words/${id}.png`}
      x={x}
      y={y}
      width={size}
      height={size}
      onError={() => setFailed(true)}
    />
  )
}

function Minus({ a, b, apples }: { a: number; b: number; apples: boolean }) {
  if (!apples) return <Num x={W / 2} y={H / 2} size={b >= 10 ? 35 : 40}>{`${a} − ${b}`}</Num>
  // Laid out like the quiz: up to 8 apples in one row, more in two.
  const perRow = a <= 8 ? a : Math.ceil(a / 2)
  const rows = Math.ceil(a / perRow)
  const step = Math.min(rows === 1 ? 26 : 20, (W - 6) / perRow)
  const top = rows === 1 ? 20 : 13
  return (
    <>
      {Array.from({ length: a }, (_, i) => (
        <Emoji
          key={i}
          x={W / 2 + ((i % perRow) - (perRow - 1) / 2) * step}
          y={top + Math.floor(i / perRow) * step}
          size={step * 0.82}
          faded={i < b}
        >
          🍎
        </Emoji>
      ))}
      <Num x={W / 2} y={rows === 1 ? 57 : 62} size={rows === 1 ? 34 : 28}>{`${a} − ${b}`}</Num>
    </>
  )
}

function Missing({ a, b }: { a: number; b: number }) {
  const wide = a >= 10
  const size = wide ? 26 : 32
  const box = wide ? 26 : 30
  // "a − " | □ | " = c", centred as a whole on the box.
  return (
    <>
      <Num x={wide ? 34 : 36} y={H / 2} size={size}>{`${a} −`}</Num>
      <rect className="preview-blank" x={80 - box / 2} y={H / 2 - box / 2} width={box} height={box} rx={7} />
      <Num x={wide ? 125 : 124} y={H / 2} size={size}>{`= ${a - b}`}</Num>
    </>
  )
}

function OddOneOut({ words, odd }: { words: string[]; odd: string }) {
  const size = 36
  return (
    <>
      {words.map((id, i) => {
        const x = W / 2 + ((i % 2) - 0.5) * 44 - size / 2
        const y = H / 2 + (Math.floor(i / 2) - 0.5) * 39 - size / 2
        return (
          <g key={id}>
            <Photo id={id} x={x} y={y} size={size} />
            {id === odd && <circle className="preview-ring" cx={x + size / 2} cy={y + size / 2} r={size / 2 + 0.5} />}
          </g>
        )
      })}
    </>
  )
}

function Pattern({ symbols }: { symbols: string[] }) {
  const step = 26
  const at = (i: number) => W / 2 + (i - symbols.length / 2) * step
  return (
    <>
      {symbols.map((s, i) => (
        <Emoji key={i} x={at(i)} y={H / 2} size={21}>
          {s}
        </Emoji>
      ))}
      <rect className="preview-blank" x={at(symbols.length) - 11} y={H / 2 - 11} width={22} height={22} rx={6} />
    </>
  )
}

function Compare({ numbers }: { numbers: number[] }) {
  const biggest = Math.max(...numbers)
  return (
    <>
      {numbers.map((n, i) => {
        const x = W / 2 + ((i % 2) - 0.5) * 56
        const y = H / 2 + (Math.floor(i / 2) - 0.5) * 37
        return (
          <g key={n}>
            <rect className={`preview-chip${n === biggest ? ' is-biggest' : ''}`} x={x - 25} y={y - 16} width={50} height={32} rx={10} />
            <Num x={x} y={y} size={23}>{n}</Num>
          </g>
        )
      })}
    </>
  )
}

function Opposite({ word }: { word: string }) {
  return (
    <>
      <Photo id={word} x={6} y={6} size={68} />
      <path className="preview-arrow" d="M84 40h30M92 31l-9 9 9 9M106 31l9 9-9 9" />
      <Photo id={word} x={123} y={26} size={28} />
    </>
  )
}

function Board({ size, children }: { size: 4 | 9; children: ReactNode }) {
  const side = 74
  const left = (W - side) / 2
  const top = (H - side) / 2
  const cell = side / size
  const block = Math.sqrt(size)
  return (
    <g transform={`translate(${left} ${top})`}>
      <rect className="preview-paper" width={side} height={side} rx={6} />
      {children}
      {Array.from({ length: size - 1 }, (_, i) => i + 1).map((i) => (
        <path
          key={i}
          className={i % block === 0 ? 'preview-line is-block' : 'preview-line'}
          d={`M${i * cell} 0V${side}M0 ${i * cell}H${side}`}
        />
      ))}
      <rect className="preview-frame" width={side} height={side} rx={6} />
    </g>
  )
}

function MiniSudoku({ grid }: { grid: (number | null)[][] }) {
  const cell = 74 / 4
  return (
    <Board size={4}>
      {grid.flatMap((row, r) =>
        row.map((v, c) =>
          v === null ? null : (
            <circle key={`${r},${c}`} cx={(c + 0.5) * cell} cy={(r + 0.5) * cell} r={cell * 0.33} fill={DOT_COLORS[v]} />
          ),
        ),
      )}
    </Board>
  )
}

// A few givens, enough to read as "the board with numbers" at card size.
const CLASSIC_GIVENS = ['5...7....', '..9..5.3.', '.8.....6.', '8...6...3', '...8.3...', '7...2...6', '.6....2..', '.4.1..5..', '....8...9']

function ClassicSudoku() {
  const cell = 74 / 9
  return (
    <Board size={9}>
      {CLASSIC_GIVENS.flatMap((row, r) =>
        [...row].map((ch, c) =>
          ch === '.' ? null : (
            <Num key={`${r},${c}`} x={(c + 0.5) * cell} y={(r + 0.5) * cell} size={7}>
              {ch}
            </Num>
          ),
        ),
      )}
    </Board>
  )
}

function drawing(preview: PreviewSpec) {
  switch (preview.kind) {
    case 'minus':
      return <Minus {...preview} />
    case 'missing':
      return <Missing {...preview} />
    case 'oddOneOut':
      return <OddOneOut {...preview} />
    case 'pattern':
      return <Pattern {...preview} />
    case 'compare':
      return <Compare {...preview} />
    case 'opposite':
      return <Opposite {...preview} />
    case 'miniSudoku':
      return <MiniSudoku {...preview} />
    case 'classicSudoku':
      return <ClassicSudoku />
  }
}

/** Decorative for a screen reader: the button around it carries the name in words. */
export function GamePreview({ preview }: { preview: PreviewSpec }) {
  return (
    <svg className="game-preview" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      {drawing(preview)}
    </svg>
  )
}
