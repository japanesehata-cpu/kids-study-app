import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { BigButton } from '../lib/BigButton'
import { usePress } from '../lib/usePress'
import { AREAS, LANGS, animalsIn, findsOf, isHome, isOpen, nameOf, type Animal, type Area, type Finds } from '../rules/animals'
import type { Arrival } from '../state/session'
import { AnimalArt } from './AnimalArt'
import { Confetti } from './Confetti'
import { IconArt } from './IconArt'
import { PictureArt } from './PictureArt'
import { ScoreBoard } from './ScoreBoard'
import { ZooHeader } from './ZooHeader'
import { placeStyle } from './pictures'
import { playArrival, playCry, playFidget, playMoveIn } from './sounds'
import { AREA_NAMES, S } from './strings'
import { useJoy } from './useJoy'
import { nameVoice, say } from './voice'

/** Before the first of them jumps, and between one and the next. */
const FIRST_MS = 500
const EACH_MS = 450
/** Somebody new takes longer: the shadow, the jump, the name. */
const NEW_MS = 1500

interface Props {
  finds: Finds
  start: Area
  /** Who has just come, right after a round. */
  arrival: Arrival | null
  onPlay: (area: Area) => void
  onHome: () => void
}

export function ZooScreen({ finds, start, arrival, onPlay, onHome }: Props) {
  const [area, setArea] = useState(start)
  const [fresh, setFresh] = useState(arrival)
  const [counting, setCounting] = useState(arrival !== null)
  const open = AREAS.filter((a) => isOpen(finds, a))
  const at = open.indexOf(area)
  const before: Area | undefined = open[at - 1]
  const after: Area | undefined = open[at + 1]
  const isNew = fresh !== null && after !== undefined && !animalsIn(after).some((a) => isHome(finds, a))
  const glad = fresh && !counting ? fresh : null
  // Those who are new come first, one at a time.
  const newcomers = fresh?.newcomers ?? []
  const waitOf = (animal: Animal) => {
    if (!glad || !glad.animals.includes(animal)) return null
    const place = newcomers.indexOf(animal)
    if (place >= 0) return FIRST_MS + place * NEW_MS
    return FIRST_MS + newcomers.length * NEW_MS + glad.animals.filter((a) => !newcomers.includes(a)).indexOf(animal) * EACH_MS
  }
  const full = animalsIn(area).every((a) => isHome(finds, a) && (!counting || !newcomers.includes(a)))
  const go = (to: Area) => {
    setFresh(null)
    setArea(to)
  }
  // Lines of news; the animals leave room for them.
  const news = [
    ...(newcomers.length > 0 ? [S.came(newcomers.map((a) => nameOf(a, 'ja')))] : []),
    ...(isNew && after ? [S.opened(AREA_NAMES[after])] : []),
  ]
  return (
    <div className="screen zoo" style={{ '--news': news.length } as React.CSSProperties}>
      <span key={area} className="place" style={placeStyle(area)} aria-hidden="true" />
      <ZooHeader onHome={onHome}>
        <h1 className="area-name">
          {full && <span className="area-crown"><PictureArt name="crown" emoji="👑" /></span>}
          {AREA_NAMES[area]}
        </h1>
      </ZooHeader>
      {glad && news.length > 0 && (
        <motion.p className="zoo-news" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 240, damping: 14, delay: 0.3 }}>
          {news.map((line) => <span key={line}>{line}</span>)}
        </motion.p>
      )}
      <ul className="residents" key={`${area}-list`}>
        {animalsIn(area).map((animal) => (
          <Resident key={animal} animal={animal} finds={finds} wait={waitOf(animal)} isNew={newcomers.includes(animal)} />
        ))}
      </ul>
      <div className="zoo-buttons">
        <BigButton className={`icon${before ? '' : ' gone'}`} label={S.previousArea} onClick={() => before && go(before)}>
          <IconArt icon="arrow" back />
        </BigButton>
        <BigButton className="main" label={S.play} onClick={() => onPlay(area)}>{S.play}</BigButton>
        <BigButton className={`icon${after ? '' : ' gone'}${isNew && !counting ? ' new-area' : ''}`} label={S.nextArea} onClick={() => after && go(after)}>
          <IconArt icon="arrow" />
        </BigButton>
      </div>
      {glad && <Confetti delay={0.3} />}
      {counting && arrival && (
        <ScoreBoard
          arrival={arrival}
          onDone={() => {
            setCounting(false)
            playArrival()
          }}
        />
      )}
    </div>
  )
}

/** `wait`: after how long it is glad about having been found; null for not at all. Somebody
 * new is only a shadow until then. */
function Resident({ animal, finds, wait, isNew }: { animal: Animal; finds: Finds; wait: number | null; isNew: boolean }) {
  const { controls, rejoice } = useJoy(animal)
  const [moved, setMoved] = useState(!isNew)
  const home = isHome(finds, animal) && moved
  const known = LANGS.filter((lang) => findsOf(finds, animal, lang) > 0)
  useEffect(() => {
    if (wait === null) return
    const timer = setTimeout(() => {
      rejoice()
      if (!isNew) return
      setMoved(true)
      playMoveIn()
      say(nameVoice(animal, 'ja'))
      playCry(animal, 0.9)
    }, wait)
    return () => clearTimeout(timer)
    // Once, on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wait])
  const press = usePress(() => {
    if (!home) return playFidget()
    say(...known.map((lang) => nameVoice(animal, lang)))
    playCry(animal, 0.4 + known.length * 0.65)
    rejoice()
  })
  return (
    <li>
      <button type="button" className={`resident${home ? '' : ' hiding'}${isNew && moved ? ' moved-in' : ''}`} data-animal={animal} aria-label={home ? nameOf(animal, 'ja') : S.hidden} {...press}>
        <motion.span className="resident-art" animate={controls}>
          {isNew && moved && <span className="sparks" aria-hidden="true">{Array.from({ length: 10 }, (_, i) => <i key={i} style={{ '--turn': `${i * 36}deg` } as React.CSSProperties} />)}</span>}
          <AnimalArt animal={animal} shadow={!home} />
        </motion.span>
        <span className="sign">
          {home ? known.map((lang) => <span key={lang} lang={lang}>{nameOf(animal, lang)}</span>) : <span>?</span>}
        </span>
      </button>
    </li>
  )
}
