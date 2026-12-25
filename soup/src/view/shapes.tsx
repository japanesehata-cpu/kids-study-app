/* Small shapes that the ingredients and the friends have in common, so that the star on the
 * shelf is visibly the star on the rabbit. All are centred on 0,0 and about 20 wide. */

export function Star() {
  return <path d="M0-10 3-3.5 10-3 4.7 1.6 6.3 8.6 0 4.8-6.3 8.6-4.7 1.6-10-3-3-3.5z" fill="#ffc93c" stroke="#e39a1c" strokeWidth={1.2} strokeLinejoin="round" />
}

export function Flower() {
  return (
    <g>
      {[0, 72, 144, 216, 288].map((r) => (
        <circle key={r} cy={-5.6} r={4.7} fill="#fff" stroke="#f06a9b" strokeWidth={1.3} transform={`rotate(${r})`} />
      ))}
      <circle r={3.8} fill="#ff7fac" />
    </g>
  )
}

export function Bubble() {
  return (
    <g>
      <circle r={8.5} fill="#a5efe4" stroke="#38b3a3" strokeWidth={1.4} />
      <path d="M-4.5-2.5A5 5 0 0 1-.5-5" stroke="#fff" strokeWidth={2.2} strokeLinecap="round" fill="none" />
    </g>
  )
}

export function Crown() {
  return (
    <g strokeLinejoin="round">
      <path d="M-24 14-28-12-13 0 0-20 13 0 28-12 24 14z" fill="#ffd24a" stroke="#d99a16" strokeWidth={2.5} />
      <circle cy={5} r={4.5} fill="#ff7fac" />
      <circle cx={-14} cy={7} r={3} fill="#7cc8f5" />
      <circle cx={14} cy={7} r={3} fill="#7cc8f5" />
    </g>
  )
}

export function Ribbon() {
  return (
    <g fill="#ff6f9f" stroke="#cf3f74" strokeWidth={2.2} strokeLinejoin="round">
      <path d="M-3 4-13 20-4 18-1 8zM3 4 13 20 4 18 1 8z" />
      <path d="M0 0Q-14-16-25-10-28 0-25 10-14 14 0 0zM0 0Q14-16 25-10 28 0 25 10 14 14 0 0z" />
      <circle r={6} />
    </g>
  )
}

/** One wing, growing to the right from 0,0. */
export function Wing() {
  return (
    <g fill="#dff1ff" stroke="#6fb2e0" strokeWidth={2.5} strokeLinejoin="round">
      <path d="M0 4Q14-32 52-34 58-22 48-14 54-4 42 2 44 12 30 13 14 18 0 4z" />
      <path d="M14-6Q26-20 42-22M16 4Q28-6 40-6" fill="none" strokeWidth={2} strokeLinecap="round" />
    </g>
  )
}

/** One boot, seen from the front. */
export function Shoe() {
  return (
    <g stroke="#b8324a" strokeWidth={2.2} strokeLinejoin="round">
      <path d="M-11-12H11V0Q18 6 17 13 0 17-17 13-18 6-11 0z" fill="#f2566f" />
      <path d="M-11 5Q-9 1-4 1" fill="none" stroke="#fff" strokeWidth={2.8} strokeLinecap="round" />
      <rect x={-14} y={-18} width={28} height={9} rx={4.5} fill="#fff" />
    </g>
  )
}
