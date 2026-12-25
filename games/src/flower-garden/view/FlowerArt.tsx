/** Petals come in fives of one colour, so a big number can be counted as 5 + 5 + 2. */
const GROUP_COLORS = ['#ff8fb8', '#6fc3f2', '#ffc94d', '#b394f0']

interface PetalProps {
  count: number
  cx: number
  cy: number
  /** Distance from the centre to the middle of each petal. */
  radius: number
  length: number
}

export function Petals({ count, cx, cy, radius, length }: PetalProps) {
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
            fill={GROUP_COLORS[group % GROUP_COLORS.length]}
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

/** A flower with exactly as many petals as its magic number, so each number has its own. */
export function FlowerArt({ petals, stem = false }: { petals: number; stem?: boolean }) {
  return (
    <svg viewBox={stem ? '0 0 100 150' : '0 0 100 100'} aria-hidden="true">
      {stem && (
        <g stroke="#7fc58a" strokeWidth={6} strokeLinecap="round" fill="none">
          <path d="M50 60 Q46 110 50 148" />
          <path d="M49 120 q-20 -4 -24 -20 q20 2 24 20z" fill="#a5dba9" strokeWidth={2} />
        </g>
      )}
      <Petals count={petals} cx={50} cy={50} radius={29} length={17} />
      <circle cx={50} cy={50} r={17} fill={CENTERS[petals % CENTERS.length]} stroke="#fff" strokeWidth={2} />
      <g fill="#6b4a63">
        <circle cx={44} cy={48} r={2} />
        <circle cx={56} cy={48} r={2} />
      </g>
      <path d="M45 54 q5 5 10 0" stroke="#6b4a63" strokeWidth={1.8} fill="none" strokeLinecap="round" />
    </svg>
  )
}
