import { useState, type ReactNode } from 'react'
import type { PreviewSpec } from '../domain/gamePicks'
import { formatClockKey } from '../domain/questionGenerators/clock'
import { SPOT_PICTURES } from '../domain/spotPictures'
import { useI18n } from '../i18n/I18nContext'
import { ClockFace } from './ClockFace'
import { SPEAKER_PATH } from './SpeakerIcon'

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
  panda: '🐼',
  penguin: '🐧',
  strawberry: '🍓',
  hippopotamus: '🦛',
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
function Photo({ id, x, y, size, round = false }: { id: string; x: number; y: number; size: number; round?: boolean }) {
  const [failed, setFailed] = useState(false)
  if (failed) return <Emoji x={x + size / 2} y={y + size / 2} size={size * 0.8}>{PHOTO_FALLBACK[id] ?? '❔'}</Emoji>
  return (
    <image
      href={`${import.meta.env.BASE_URL}images/words/${id}.png`}
      x={x}
      y={y}
      width={size}
      height={size}
      className={round ? 'preview-round' : undefined}
      onError={() => setFailed(true)}
    />
  )
}

function Sum({ operator, a, b, apples }: { operator: '+' | '−'; a: number; b: number; apples: boolean }) {
  const text = `${a} ${operator} ${b}`
  if (!apples) return <Num x={W / 2} y={H / 2} size={b >= 10 ? 35 : 40}>{text}</Num>
  // Laid out like the quiz: − fades what is taken away; + puts the second group after a gap,
  // or on a row of its own when there are many.
  const plus = operator === '+'
  const total = plus ? a + b : a
  const oneRow = total <= 8
  const perRow = oneRow ? total + (plus ? 0.6 : 0) : plus ? Math.max(a, b) : Math.ceil(a / 2)
  const step = Math.min(oneRow ? 26 : 20, (W - 6) / perRow)
  const top = oneRow ? 20 : 13
  const place = (i: number): [number, number] => {
    if (oneRow) return [i + (plus && i >= a ? 0.6 : 0), 0]
    const inFirst = plus ? a : perRow
    return i < inFirst ? [i, 0] : [i - inFirst, 1]
  }
  return (
    <>
      {Array.from({ length: total }, (_, i) => {
        const [column, row] = place(i)
        return (
          <Emoji key={i} x={W / 2 + (column - (perRow - 1) / 2) * step} y={top + row * step} size={step * 0.82} faded={!plus && i < b}>
            🍎
          </Emoji>
        )
      })}
      <Num x={W / 2} y={oneRow ? 57 : 62} size={oneRow ? 34 : 28}>{text}</Num>
    </>
  )
}

function Missing({ operator, a, b }: { operator: '+' | '−'; a: number; b: number }) {
  const wide = a >= 10
  const size = wide ? 26 : 32
  const box = wide ? 26 : 30
  // "a − " | □ | " = c", centred as a whole on the box.
  return (
    <>
      <Num x={wide ? 34 : 36} y={H / 2} size={size}>{`${a} ${operator}`}</Num>
      <rect className="preview-blank" x={80 - box / 2} y={H / 2 - box / 2} width={box} height={box} rx={7} />
      <Num x={wide ? 125 : 124} y={H / 2} size={size}>{`= ${operator === '+' ? a + b : a - b}`}</Num>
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

function ClassicSudoku({ grid }: { grid: (number | null)[][] }) {
  const cell = 74 / 9
  return (
    <Board size={9}>
      {grid.flatMap((row, r) =>
        row.map((v, c) =>
          v === null ? null : (
            <Num key={`${r},${c}`} x={(c + 0.5) * cell} y={(r + 0.5) * cell} size={7}>
              {v}
            </Num>
          ),
        ),
      )}
    </Board>
  )
}

/** 🔊 as in the quiz: this one is asked by voice. */
function Speaker({ x, y, size }: { x: number; y: number; size: number }) {
  return (
    <g transform={`translate(${x - size / 2} ${y - size / 2}) scale(${size / 24})`}>
      <circle className="preview-speaker" cx={12} cy={12} r={12} />
      <path className="preview-speaker-icon" d={SPEAKER_PATH} />
    </g>
  )
}

function Pencil({ x, y }: { x: number; y: number }) {
  return <Emoji x={x} y={y} size={24}>✏️</Emoji>
}

function ReadWord({ word, label }: { word: string; label: string }) {
  return (
    <>
      <Photo id={word} x={W / 2 - 25} y={1} size={50} />
      <Num x={W / 2} y={65} size={Math.min(25, 250 / label.length)}>{label}</Num>
    </>
  )
}

function HearWord({ word }: { word: string }) {
  return (
    <>
      <Speaker x={38} y={H / 2} size={44} />
      <Photo id={word} x={82} y={8} size={64} />
    </>
  )
}

function HearSentence({ colors }: { colors: string[] }) {
  return (
    <>
      <Speaker x={38} y={H / 2} size={44} />
      <rect className="preview-chip" x={72} y={12} width={80} height={56} rx={14} />
      <Num x={112} y={30} size={24}>?</Num>
      {colors.map((color, i) => (
        <circle key={color} cx={92 + i * 20} cy={54} r={7} fill={color} />
      ))}
    </>
  )
}

function HearLetter({ letters }: { letters: string[] }) {
  return (
    <>
      <Speaker x={32} y={H / 2} size={40} />
      {letters.map((letter, i) => {
        const x = 84 + (i % 2) * 48
        const y = H / 2 + (Math.floor(i / 2) - 0.5) * 38
        return (
          <g key={letter}>
            <rect className="preview-chip" x={x - 22} y={y - 17} width={44} height={34} rx={9} />
            <Num x={x} y={y} size={letter.length > 1 ? 18 : 25}>{letter}</Num>
          </g>
        )
      })}
    </>
  )
}

function MatchCase({ upper, lower }: { upper: string; lower: string }) {
  return (
    <>
      <Num x={38} y={H / 2} size={54}>{upper}</Num>
      <path className="preview-arrow" d="M65 40h30M73 31l-9 9 9 9M87 31l9 9-9 9" />
      <Num x={122} y={H / 2 - 3} size={54}>{lower}</Num>
    </>
  )
}

function Trace({ text }: { text: string }) {
  return (
    <>
      <text className="preview-trace" x={W / 2 - 8} y={H / 2} fontSize={text.length > 1 ? 48 : 62} textAnchor="middle" dominantBaseline="central">
        {text}
      </text>
      <Pencil x={W / 2 + (text.length > 1 ? 50 : 36)} y={54} />
    </>
  )
}

function Write() {
  return (
    <>
      <Speaker x={38} y={H / 2} size={44} />
      <rect className="preview-blank" x={82} y={12} width={56} height={56} rx={10} />
      <Pencil x={118} y={46} />
    </>
  )
}

function Clock({ hour, minute, set }: { hour: number; minute: number; set: boolean }) {
  const { lang } = useI18n()
  const time = formatClockKey(`${hour}:${minute}`, lang)
  const ems = [...time].reduce((sum, c) => sum + (c <= '~' ? 0.62 : 1), 0)
  const size = Math.min(24, 68 / ems)
  const face = (x: number) => (
    <g transform={`translate(${x} 4)`}>
      <ClockFace hour={hour} minute={minute} size={72} />
    </g>
  )
  // よむ: the clock, then what it says. はりを あわせる: the time, then a clock being set to it.
  return set ? (
    <>
      <rect className="preview-chip is-biggest" x={3} y={23} width={74} height={34} rx={11} />
      <Num x={40} y={H / 2} size={size}>{time}</Num>
      {face(85)}
      <Emoji x={143} y={62} size={26}>👆</Emoji>
    </>
  ) : (
    <>
      {face(3)}
      <rect className="preview-chip" x={82} y={6} width={74} height={31} rx={10} />
      <Num x={119} y={22} size={size}>{time}</Num>
      <rect className="preview-chip" x={82} y={43} width={74} height={31} rx={10} />
      <Num x={119} y={59} size={24}>?</Num>
    </>
  )
}

/** The scene with a ring around each difference: how many there are, and how small. */
function Spot({ scene, differences }: { scene: string; differences: string[] }) {
  const height = 78
  const width = height * 1.5
  const changes = SPOT_PICTURES.find((p) => p.id === scene)?.changes.filter((c) => differences.includes(c.id)) ?? []
  return (
    <svg x={(W - width) / 2} y={(H - height) / 2} width={width} height={height} viewBox="0 0 100 100" preserveAspectRatio="none">
      <image
        href={`${import.meta.env.BASE_URL}images/spot-pictures/${scene}/base.webp`}
        width={100}
        height={100}
        preserveAspectRatio="none"
      />
      {changes.map(({ id, area: [left, right, top, bottom] }) => (
        <ellipse
          key={id}
          className="preview-spot-ring"
          cx={(left + right) / 2}
          cy={(top + bottom) / 2}
          rx={(right - left) / 2 + 2}
          ry={(bottom - top) / 2 + 3}
        />
      ))}
    </svg>
  )
}

function Money({ amount, coins }: { amount: number; coins: string[] }) {
  const { lang } = useI18n()
  const size = coins.length === 1 ? 44 : 40
  return (
    <>
      <Num x={W / 2} y={17} size={26}>{lang === 'ja' ? `${amount}えん` : `¥${amount}`}</Num>
      {coins.map((id, i) => (
        <Photo key={id} id={id} x={W / 2 + (i - coins.length / 2) * (size + 4) + 2} y={35} size={size} round />
      ))}
    </>
  )
}

function drawing(preview: PreviewSpec) {
  switch (preview.kind) {
    case 'sum':
      return <Sum {...preview} />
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
      return <ClassicSudoku {...preview} />
    case 'readWord':
      return <ReadWord {...preview} />
    case 'hearWord':
      return <HearWord {...preview} />
    case 'hearSentence':
      return <HearSentence {...preview} />
    case 'hearLetter':
      return <HearLetter {...preview} />
    case 'matchCase':
      return <MatchCase {...preview} />
    case 'trace':
      return <Trace {...preview} />
    case 'write':
      return <Write />
    case 'readClock':
      return <Clock hour={preview.hour} minute={preview.minute} set={false} />
    case 'setClock':
      return <Clock hour={preview.hour} minute={preview.minute} set />
    case 'spot':
      return <Spot {...preview} />
    case 'money':
      return <Money {...preview} />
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
