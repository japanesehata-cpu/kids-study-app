/** Petals come in fives of one colour, so a big number can be counted as 5 + 5 + 2. */
const GROUP_COLORS = ['#ff8fb8', '#6fc3f2', '#ffc94d', '#b394f0']
const GOLDEN_COLORS = ['#ffc21f', '#ffdf70', '#ffac14', '#ffeb9c']

interface PetalProps {
  count: number
  cx: number
  cy: number
  /** Distance from the centre to the middle of each petal. */
  radius: number
  length: number
  colors?: string[]
}

export function Petals({ count, cx, cy, radius, length, colors = GROUP_COLORS }: PetalProps) {
  const groups = Math.ceil(count / 5)
  const gap = groups > 1 ? 0.55 : 0
  const unit = 360 / (count + gap * groups)
  const width = Math.min(length * 0.95, ((2 * Math.PI * radius) / 360) * unit * 0.52)
  return (
    <g>
      {Array.from({ length: count }, (_, i) => {
        const group = Math.floor(i / 5)
        return (
          <ellipse
            key={i}
            cx={cx}
            cy={cy - radius}
            rx={width}
            ry={length}
            fill={colors[group % colors.length]}
            stroke="#fff"
            strokeWidth={1}
            transform={`rotate(${(i + gap * group) * unit} ${cx} ${cy})`}
          />
        )
      })}
    </g>
  )
}

const CENTERS = ['#fff2b8', '#ffe0ec', '#e3f6ff', '#efe6ff']

/** A flower with exactly as many petals as its magic number, so each number has its own.
 * A golden one also glows and sparkles: colour alone must not tell it apart. */
export function FlowerArt({ petals, stem = false, golden = false }: { petals: number; stem?: boolean; golden?: boolean }) {
  return (
    <svg viewBox={stem ? '0 0 100 150' : '0 0 100 100'} aria-hidden="true">
      {stem && (
        <g stroke="#7fc58a" strokeWidth={6} strokeLinecap="round" fill="none">
          <path d="M50 60 Q46 110 50 148" />
          <path d="M49 120 q-20 -4 -24 -20 q20 2 24 20z" fill="#a5dba9" strokeWidth={2} />
        </g>
      )}
      {golden && <circle cx={50} cy={50} r={50} fill="#ffe27a" opacity={0.5} />}
      <Petals count={petals} cx={50} cy={50} radius={29} length={17} colors={golden ? GOLDEN_COLORS : undefined} />
      <circle cx={50} cy={50} r={17} fill={golden ? '#fff6cf' : CENTERS[petals % CENTERS.length]} stroke="#fff" strokeWidth={2} />
      <g fill="#6b4a63">
        <circle cx={44} cy={48} r={2} />
        <circle cx={56} cy={48} r={2} />
      </g>
      <path d="M45 54 q5 5 10 0" stroke="#6b4a63" strokeWidth={1.8} fill="none" strokeLinecap="round" />
      {golden && (
        <g fill="#fff" stroke="#f0a400" strokeWidth={2} strokeLinejoin="round">
          <path d="M84 2 88 13 99 17 88 21 84 32 80 21 69 17 80 13z" />
          <path d="M14 72 17 80 25 83 17 86 14 94 11 86 3 83 11 80z" />
        </g>
      )}
    </svg>
  )
}
