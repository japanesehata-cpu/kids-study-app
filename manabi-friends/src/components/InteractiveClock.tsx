import { useRef, useState, type PointerEvent } from 'react'
import { useI18n } from '../i18n/I18nContext'
import { formatClockKey } from '../domain/questionGenerators/clock'
import { ClockDial } from './ClockDial'

interface InteractiveClockProps {
  /** "minutes since 12:00" (0-719) to start the hands at. */
  initialTotalMinutes: number
  /** Fires on every hand move with the current 12-hour hour and minute — lets the question
   * track what the child has set without this component knowing about answers at all. */
  onChange: (hour12: number, minute: number) => void
  /** Minute hand snaps to multiples of this (5 → 3:00, 3:05, 3:10…). Small fingers can't
   * reliably land on one exact minute; a question whose answer is a multiple of 5 stays
   * exactly as answerable with far less fiddly dragging. */
  minuteStep?: number
  /** Answered: the hands stay where they are. */
  disabled?: boolean
}

type DragTarget = 'hour' | 'minute' | null

/** Smallest difference between two clock angles (0-180). */
function angleDiff(a: number, b: number): number {
  const d = Math.abs(a - b) % 360
  return d > 180 ? 360 - d : d
}

/** Angle (0-360, clockwise from 12 o'clock) of a pointer position relative to the clock's center. */
function angleFromCenter(clientX: number, clientY: number, rect: DOMRect): number {
  const dx = clientX - (rect.left + rect.width / 2)
  const dy = clientY - (rect.top + rect.height / 2)
  const deg = (Math.atan2(dx, -dy) * 180) / Math.PI
  return deg < 0 ? deg + 360 : deg
}

/** Real analog clocks couple both hands to a single continuous position — the hour hand
 * creeps forward through each hour rather than jumping at :00 — so this tracks one
 * "minutes since 12:00" value (0-719) as the sole source of truth for both hands and the
 * reading under them, instead of two independently-set numbers that could show an
 * impossible hand position. */
export function InteractiveClock({ initialTotalMinutes, onChange, minuteStep = 1, disabled = false }: InteractiveClockProps) {
  const { lang } = useI18n()
  const svgRef = useRef<SVGSVGElement>(null)
  const dragTarget = useRef<DragTarget>(null)
  const [totalMinutes, setTotalMinutes] = useState(initialTotalMinutes)

  const hour12 = Math.floor(totalMinutes / 60) % 12
  const minute = totalMinutes % 60
  const displayHour = hour12 === 0 ? 12 : hour12

  function updateTotalMinutes(updater: (prev: number) => number) {
    setTotalMinutes((prev) => {
      const next = updater(prev)
      const nextHour12 = Math.floor(next / 60) % 12
      onChange(nextHour12 === 0 ? 12 : nextHour12, next % 60)
      return next
    })
  }

  const hourAngle = totalMinutes * 0.5
  const minuteAngle = minute * 6

  function moveTo(clientX: number, clientY: number) {
    const svg = svgRef.current
    if (!svg || !dragTarget.current) return
    const angle = angleFromCenter(clientX, clientY, svg.getBoundingClientRect())

    if (dragTarget.current === 'minute') {
      const rawMinute = (Math.round(angle / (6 * minuteStep)) * minuteStep) % 60
      updateTotalMinutes((prev) => {
        const prevMinute = prev % 60
        const hourBase = prev - prevMinute
        let nextHourBase = hourBase
        // Crossing the 12 while dragging should roll the hour over, same as a real clock.
        if (prevMinute > 45 && rawMinute < 15) nextHourBase = hourBase + 60
        else if (prevMinute < 15 && rawMinute > 45) nextHourBase = hourBase - 60
        return (((nextHourBase + rawMinute) % 720) + 720) % 720
      })
    } else {
      // The hour whose hand position at the CURRENT minute is closest to the finger — at 9:30
      // a real hour hand sits halfway between 9 and 10, and plain round(angle / 30) turned a
      // correctly placed hand there into 10.
      updateTotalMinutes((prev) => {
        const prevMinute = prev % 60
        const rawHour = ((Math.round((angle - prevMinute * 0.5) / 30) % 12) + 12) % 12
        return rawHour * 60 + prevMinute
      })
    }
  }

  /** A drag can start ANYWHERE on the face, not only on a thin hand: the hand pointing
   * closer to where the finger landed is the one that moves. When both hands point roughly
   * the same way, distance from the center decides (the minute hand is the longer one). */
  function handlePointerDown(e: PointerEvent<SVGSVGElement>) {
    const svg = svgRef.current
    if (!svg || disabled) return
    e.preventDefault()
    const rect = svg.getBoundingClientRect()
    const angle = angleFromCenter(e.clientX, e.clientY, rect)
    const radius = (Math.hypot(e.clientX - (rect.left + rect.width / 2), e.clientY - (rect.top + rect.height / 2)) / rect.width) * 100
    const toHour = angleDiff(angle, hourAngle)
    const toMinute = angleDiff(angle, minuteAngle)
    dragTarget.current = Math.abs(toHour - toMinute) < 25 ? (radius > 20 ? 'minute' : 'hour') : toMinute < toHour ? 'minute' : 'hour'
    try {
      svg.setPointerCapture(e.pointerId)
    } catch {
      // Capture is a nicety (keeps the drag when the finger strays off the face); never let
      // it stop the hand from moving.
    }
    moveTo(e.clientX, e.clientY)
  }

  function handlePointerMove(e: PointerEvent<SVGSVGElement>) {
    if (!dragTarget.current) return
    moveTo(e.clientX, e.clientY)
  }

  function endDrag(e: PointerEvent<SVGSVGElement>) {
    dragTarget.current = null
    try {
      svgRef.current?.releasePointerCapture(e.pointerId)
    } catch {
      // not captured
    }
  }

  const reading = formatClockKey(`${displayHour}:${minute}`, lang)

  return (
    <div className="interactive-clock">
      <svg
        ref={svgRef}
        viewBox="0 0 100 100"
        role="img"
        aria-label={reading}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        style={{ touchAction: 'none', cursor: 'grab' }}
      >
        {/* The whole face is the hit area; the knobs show what to grab. */}
        <ClockDial hourAngle={hourAngle} minuteAngle={minuteAngle} knobs />
      </svg>
      <p className="clock-reading">{reading}</p>
    </div>
  )
}
