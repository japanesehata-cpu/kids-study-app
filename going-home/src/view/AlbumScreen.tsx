import { motion } from 'framer-motion'
import { useEffect, useMemo, useRef, useState } from 'react'
import { BigButton } from '../lib/BigButton'
import { WAYS, type Place, type Tool } from '../rules/tools'
import { loadSave } from '../state/save'
import { Burst, type BurstAt } from './Burst'
import { IconArt } from './IconArt'
import { actFor } from './motion/acts'
import { layoutOf, widthOf } from './motion/layout'
import { stateAt } from './motion/track'
import { Petals } from './Petals'
import { Photo } from './Photo'
import { play } from './sounds'
import { S, wayName } from './strings'
import { TripHeader } from './TripHeader'
import { useScript } from './useScript'
import { Backdrop, CatArt, Mover, ToolMover, World } from './World'

const STAY_MS = 1200

export function AlbumScreen({ onHome }: { onHome: () => void }) {
  const [album] = useState(() => loadSave().album)
  const [open, setOpen] = useState<{ place: Place; tool: Tool } | null>(null)
  return (
    <div className="screen album">
      <TripHeader onHome={onHome} />
      <div className="photos">
        {WAYS.map(({ place, tool, way }) =>
          album.includes(way) ? (
            <BigButton key={way} className="frame" label={wayName(place, tool)} onClick={() => setOpen({ place, tool })}>
              <Photo place={place} tool={tool} />
            </BigButton>
          ) : (
            <span key={way} className="frame" role="img" aria-label={S.unknown}>
              <Photo place={place} tool={null} />
            </span>
          ),
        )}
      </div>
      {album.length === WAYS.length && <Petals />}
      {open && <Replay key={`${open.place}-${open.tool}`} {...open} onClose={() => setOpen(null)} />}
    </div>
  )
}

/** The same way across once more, large. */
function Replay({ place, tool, onClose }: { place: Place; tool: Tool; onClose: () => void }) {
  const layout = useMemo(() => layoutOf([place]), [place])
  const act = useMemo(() => actFor(layout, 0, tool), [layout, tool])
  const start = useMemo(() => ({ cat: stateAt(act.cat, 0), tool: stateAt(act.tool, 0) }), [act])
  const cat = useRef<HTMLSpanElement>(null)
  const thing = useRef<HTMLSpanElement>(null)
  const over = useRef<HTMLSpanElement>(null)
  const [bursts, setBursts] = useState<BurstAt[]>([])
  const close = useRef(onClose)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const [, setScript] = useScript(cat, thing, over, ({ sound }, { x, y }) => {
    play(sound)
    if (sound === 'cross') setBursts([{ id: 1, picture: 'icon-sparkle', x, y: y + 70 }])
  })
  useEffect(() => {
    close.current = onClose
  })
  useEffect(() => {
    setScript({
      ...act,
      then: () => {
        timer.current = setTimeout(() => close.current(), STAY_MS)
      },
    })
    return () => clearTimeout(timer.current)
  }, [act, setScript])
  return (
    <div className="overlay replay" onClick={onClose}>
      <motion.div className="replay-card" initial={{ scale: 0.5 }} animate={{ scale: 1 }} transition={{ duration: 0.25 }}>
        <Backdrop daytime="noon" />
        <div className="stage">
          <World layout={layout}>
            <ToolMover tool={tool} zone={widthOf(layout, 0)} state={start.tool} front={act.front} element={thing} over={over} />
            <Mover className="cat" state={start.cat} element={cat}>
              <CatArt />
            </Mover>
            {bursts.map((burst) => (
              <Burst key={burst.id} {...burst} />
            ))}
          </World>
        </div>
      </motion.div>
      <BigButton className="icon" label={S.close} onClick={onClose}>
        <IconArt icon="arrow" back />
      </BigButton>
    </div>
  )
}
