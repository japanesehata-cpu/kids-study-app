import { ClockDial } from './ClockDial'

interface ClockFaceProps {
  hour: number
  minute: number
  size?: number
}

export function ClockFace({ hour, minute, size = 160 }: ClockFaceProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      role="img"
      aria-label={`${hour}:${String(minute).padStart(2, '0')}`}
    >
      <ClockDial hourAngle={((hour % 12) + minute / 60) * 30} minuteAngle={minute * 6} />
    </svg>
  )
}
