/** A point on the 100×100 clock face, clockwise from 12 o'clock. */
export function pointOnCircle(angleDeg: number, radius: number): { x: number; y: number } {
  const angleRad = (angleDeg * Math.PI) / 180
  return { x: 50 + radius * Math.sin(angleRad), y: 50 - radius * Math.cos(angleRad) }
}
