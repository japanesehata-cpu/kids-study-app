import { Picture } from './Picture'

const ICONS = { home: ['icon-home', '🏠'], hand: ['icon-hand', '👆'], arrow: ['icon-arrow', '▶'], crown: ['crown', '👑'] } as const

/** The pictures on the buttons, the same in every app. */
export function IconArt({ icon }: { icon: keyof typeof ICONS }) {
  const [name, emoji] = ICONS[icon]
  return (
    <svg className="icon-art" viewBox="0 0 100 100" aria-hidden="true">
      <Picture name={name} width={100} height={100}>
        <text x={50} y={78} fontSize={76} textAnchor="middle">
          {emoji}
        </text>
      </Picture>
    </svg>
  )
}
