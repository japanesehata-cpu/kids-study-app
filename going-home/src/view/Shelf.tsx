import { motion } from 'framer-motion'
import type { Tool } from '../rules/tools'
import { usePress } from '../lib/usePress'
import { IconArt } from './IconArt'
import { PictureArt } from './PictureArt'
import { TOOL_EMOJI } from './pictures'
import { S, TOOL_NAMES } from './strings'

interface Props {
  tools: readonly Tool[]
  /** Not there just now: their place stays empty. */
  away: readonly Tool[]
  busy: boolean
  /** Helpful ones that sway a little. */
  hints: readonly Tool[]
  guide: boolean
  onChoose: (tool: Tool) => void
}

export function Shelf({ tools, away, busy, hints, guide, onChoose }: Props) {
  return (
    <div className={`shelf${busy ? ' busy' : ''}`} role="group" aria-label={S.shelf}>
      {tools.map((tool) => (
        <span key={tool} className="slot" data-tool={tool}>
          {!away.includes(tool) && <ToolButton tool={tool} hint={hints.includes(tool)} onChoose={onChoose} />}
        </span>
      ))}
      {guide && <GuideHand count={tools.length} />}
    </div>
  )
}

function ToolButton({ tool, hint, onChoose }: { tool: Tool; hint: boolean; onChoose: (tool: Tool) => void }) {
  const press = usePress(() => onChoose(tool))
  return (
    <button type="button" className={`tool${hint ? ' hint' : ''}`} aria-label={TOOL_NAMES[tool]} {...press}>
      <PictureArt name={`tool-${tool}`} emoji={TOOL_EMOJI[tool]} />
    </button>
  )
}

/** Taps on every tool in turn, and so gives nothing away. It never takes a touch itself. */
function GuideHand({ count }: { count: number }) {
  const at = Array.from({ length: count }, (_, i) => `${((i + 0.5) / count) * 100}%`)
  // Twice each: it arrives, and it stays for a tap.
  const left = at.flatMap((x) => [x, x])
  return (
    <motion.span
      className="guide-hand" initial={{ left: left[0] }} animate={{ left, scale: left.map((_, i) => (i % 2 ? 0.85 : 1.15)) }}
      transition={{ duration: count * 1.1, repeat: Infinity, ease: 'easeInOut' }}
    >
      <IconArt icon="hand" />
    </motion.span>
  )
}
