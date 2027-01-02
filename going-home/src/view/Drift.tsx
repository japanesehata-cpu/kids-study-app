/** Petals in the wind; at night the stars twinkle instead (docs/functional-design.md 2). */
export function Drift({ night }: { night: boolean }) {
  return (
    <span className={`drift${night ? ' stars' : ''}`} aria-hidden="true">
      {Array.from({ length: 9 }, (_, i) => <span key={i} />)}
    </span>
  )
}
