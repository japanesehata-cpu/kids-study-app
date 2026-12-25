/* Small shapes that the ingredients and the friends have in common, so that the star on the
 * shelf is visibly the star on the rabbit. All are centred on 0,0 and about 20 wide. */

export function Star() {
  return (
    <g strokeLinejoin="round">
      {/* The wide line rounds the tips, as in the picture. */}
      <path d="M0-8.5 2.7-3.2 8.5-2.5 4.2 1.6 5.4 7.4 0 4.5-5.4 7.4-4.2 1.6-8.5-2.5-2.7-3.2z" fill="#c98a3a" stroke="#c98a3a" strokeWidth={4.4} />
      <path d="M0-8.5 2.7-3.2 8.5-2.5 4.2 1.6 5.4 7.4 0 4.5-5.4 7.4-4.2 1.6-8.5-2.5-2.7-3.2z" fill="#fdd862" stroke="#fdd862" strokeWidth={2} />
    </g>
  )
}

export function Flower() {
  return (
    <g>
      {[0, 72, 144, 216, 288].map((r) => (
        <circle key={r} cy={-5.6} r={4.7} fill="#fff5f5" stroke="#dc7390" strokeWidth={1.3} transform={`rotate(${r})`} />
      ))}
      <circle r={3.6} fill="#f79aa8" stroke="#dc7390" strokeWidth={0.8} />
    </g>
  )
}

export function Bubble() {
  return (
    <g>
      <circle r={8.5} fill="#b3eee2" stroke="#4fa3a8" strokeWidth={1.4} />
      <path d="M-4.5-2.5A5 5 0 0 1-.5-5" stroke="#fff" strokeWidth={2.2} strokeLinecap="round" fill="none" />
    </g>
  )
}

export function Crown() {
  return (
    <g strokeLinejoin="round">
      <g fill="#fdd96c" stroke="#b9853f" strokeWidth={2.2}>
        <path d="M-22 15-27-9-12 1 0-17 12 1 27-9 22 15Q0 20-22 15z" />
        <circle cx={-27} cy={-11} r={3.6} />
        <circle cy={-19} r={4} />
        <circle cx={27} cy={-11} r={3.6} />
      </g>
      <ellipse cy={6} rx={4} ry={5.4} fill="#ec7896" stroke="#a94b66" strokeWidth={1} />
      <circle cx={-13} cy={8} r={2.8} fill="#7fc0d6" />
      <circle cx={13} cy={8} r={2.8} fill="#7fc0d6" />
    </g>
  )
}

export function Ribbon() {
  return (
    <g fill="#f99fb2" stroke="#b65570" strokeWidth={2.2} strokeLinejoin="round">
      <path d="M-3 4-13 20-4 18-1 8zM3 4 13 20 4 18 1 8z" />
      <path d="M0 0Q-14-16-25-10-28 0-25 10-14 14 0 0zM0 0Q14-16 25-10 28 0 25 10 14 14 0 0z" />
      <circle r={6} />
    </g>
  )
}

/** One wing, growing to the right from 0,0. */
export function Wing() {
  return (
    <g fill="#def0fb" stroke="#76aad0" strokeWidth={2.5} strokeLinejoin="round">
      <path d="M0 4Q14-32 52-34 58-22 48-14 54-4 42 2 44 12 30 13 14 18 0 4z" />
      <path d="M14-6Q26-20 42-22M16 4Q28-6 40-6" fill="none" strokeWidth={2} strokeLinecap="round" />
    </g>
  )
}

/** One boot, seen from the front. */
export function Shoe() {
  return (
    <g stroke="#8a3c43" strokeWidth={2} strokeLinejoin="round">
      <path d="M-11-12H11V0Q18 6 17 13 0 17-17 13-18 6-11 0z" fill="#e35d61" />
      <path d="M-11 5Q-9 1-4 1" fill="none" stroke="#fff" strokeWidth={2.8} strokeLinecap="round" />
      <rect x={-14} y={-18} width={28} height={9} rx={4.5} fill="#fff6ec" />
    </g>
  )
}
