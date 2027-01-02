/** Petals that fall now and then; fireflies at night (docs/functional-design.md 2). */
export function Drift() {
  return (
    <span className="drift" aria-hidden="true">
      {Array.from({ length: 7 }, (_, i) => <span key={i} />)}
    </span>
  )
}
