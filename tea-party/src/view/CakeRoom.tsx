import { roomStyle } from './pictures'

/** The room behind the cake, in three parts of its picture: the wall, the top of the table and
 * the cloth in front. They hang on the place of the cake and not on the screen, so that the
 * cake stands well on the table on every screen. */
export function CakeRoom() {
  return (
    <div className="cake-room" aria-hidden="true">
      <span className="room-wall" style={roomStyle} />
      <span className="room-cloth" style={roomStyle} />
      <span className="room-table" style={roomStyle} />
    </div>
  )
}
