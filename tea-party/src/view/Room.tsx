import { roomStyle } from './pictures'

/** The room behind a scene, in three parts of its picture: the wall, the top of the table and
 * the cloth in front. They hang on what stands on the table and not on the screen, so that it
 * stands well on the table on every screen. The class says where the table lies. */
export function Room({ className }: { className: string }) {
  return (
    <div className={`room ${className}`} aria-hidden="true">
      <span className="room-wall" style={roomStyle} />
      <span className="room-cloth" style={roomStyle} />
      <span className="room-table" style={roomStyle} />
    </div>
  )
}
