import { useMemo } from 'react'
import { fits, type Place, type Tool } from '../rules/tools'
import { actFor } from './motion/acts'
import { layoutOf, widthOf } from './motion/layout'
import { stateAt } from './motion/track'
import { Backdrop, CatArt, Mover, ToolMover, World } from './World'

/** A way across, stopped at its best moment; or only the place, when `tool` is null. */
export function Photo({ place, tool }: { place: Place; tool: Tool | null }) {
  const layout = useMemo(() => layoutOf([place]), [place])
  const scene = useMemo(() => {
    if (!tool || !fits(tool, place)) return null
    const act = actFor(layout, 0, tool)
    return { front: act.front, cat: stateAt(act.cat, act.photo), tool: stateAt(act.tool, act.photo) }
  }, [layout, place, tool])
  return (
    <span className={`photo${tool ? '' : ' unknown'}`}>
      <Backdrop daytime="noon" />
      <span className="stage">
        <World layout={layout}>
          {scene && tool && (
            <>
              <ToolMover tool={tool} zone={widthOf(layout, 0)} state={scene.tool} front={scene.front} />
              <Mover className="cat" state={scene.cat}>
                <CatArt />
              </Mover>
            </>
          )}
        </World>
      </span>
    </span>
  )
}
