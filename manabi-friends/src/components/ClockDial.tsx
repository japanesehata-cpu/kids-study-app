import { pointOnCircle } from '../lib/clockAngle'

interface ClockDialProps {
  hourAngle: number
  minuteAngle: number
  /** Round grips on the hands, for a clock whose hands can be dragged. */
  knobs?: boolean
}

/** Face and hands on a 100×100 drawing. The numbers sit outside the reach of the hands, so
 * the long hand never covers the number it points to. */
export function ClockDial({ hourAngle, minuteAngle, knobs = false }: ClockDialProps) {
  const hourHand = pointOnCircle(hourAngle, 19)
  const minuteHand = pointOnCircle(minuteAngle, 30)
  const hourKnob = pointOnCircle(hourAngle, 14)
  const minuteKnob = pointOnCircle(minuteAngle, 26)
  return (
    <>
      <circle cx="50" cy="50" r="47" fill="white" stroke="#ffd3ea" strokeWidth="4" />
      {Array.from({ length: 60 }, (_, i) => {
        const inner = pointOnCircle(i * 6, i % 5 === 0 ? 42.4 : 43.6)
        const outer = pointOnCircle(i * 6, 45)
        return (
          <line
            key={i}
            x1={inner.x}
            y1={inner.y}
            x2={outer.x}
            y2={outer.y}
            stroke="#4a3b4a"
            strokeWidth={i % 15 === 0 ? 2 : i % 5 === 0 ? 1.2 : 0.4}
          />
        )
      })}
      {Array.from({ length: 12 }, (_, i) => {
        const { x, y } = pointOnCircle(i * 30, 36.5)
        return (
          <text
            key={i}
            x={x}
            y={y}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize="9.5"
            fontWeight="800"
            fill="#4a3b4a"
            style={{ pointerEvents: 'none' }}
          >
            {i === 0 ? 12 : i}
          </text>
        )
      })}
      <line x1="50" y1="50" x2={hourHand.x} y2={hourHand.y} stroke="#4a3b4a" strokeWidth="6" strokeLinecap="round" />
      <line x1="50" y1="50" x2={minuteHand.x} y2={minuteHand.y} stroke="#ff5fae" strokeWidth="4.5" strokeLinecap="round" />
      {knobs && (
        <>
          <circle cx={hourKnob.x} cy={hourKnob.y} r="5.6" fill="#4a3b4a" />
          <circle cx={minuteKnob.x} cy={minuteKnob.y} r="5.4" fill="#ff5fae" stroke="white" strokeWidth="1.3" />
        </>
      )}
      <circle cx="50" cy="50" r="3.5" fill="#4a3b4a" />
    </>
  )
}
