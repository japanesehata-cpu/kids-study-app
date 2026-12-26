import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { BigButton } from '../lib/BigButton'
import { usePress } from '../lib/usePress'
import { AREAS, LANGS, animalsIn, findsOf, isHome, isOpen, nameOf, type Animal, type Area, type Finds } from '../rules/animals'
import type { Arrival } from '../state/session'
import { AnimalArt } from './AnimalArt'
import { Confetti } from './Confetti'
import { IconArt } from './IconArt'
import { ZooHeader } from './ZooHeader'
import { placeStyle } from './pictures'
import { playArrival, playCry, playFidget } from './sounds'
import { AREA_NAMES, S } from './strings'
import { useJoy } from './useJoy'
import { nameVoice, say } from './voice'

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
  const open = AREAS.filter((a) => isOpen(finds, a))
  const at = open.indexOf(area)
  const before: Area | undefined = open[at - 1]
  const after: Area | undefined = open[at + 1]
  const isNew = fresh !== null && after !== undefined && !animalsIn(after).some((a) => isHome(finds, a))
  useEffect(() => {
    if (arrival) playArrival()
  }, [arrival])
  const go = (to: Area) => {
    setFresh(null)
    setArea(to)
  }
  return (
    <div className="screen zoo">
      <span key={area} className="place" style={placeStyle(area)} aria-hidden="true" />
      <ZooHeader onHome={onHome}>
        <h1 className="area-name">{AREA_NAMES[area]}</h1>
      </ZooHeader>
      <ul className="residents" key={`${area}-list`}>
        {animalsIn(area).map((animal) => (
          <Resident key={animal} animal={animal} finds={finds} turn={fresh ? fresh.animals.indexOf(animal) : -1} />
        ))}
      </ul>
      <div className="zoo-buttons">
        <BigButton className={`icon${before ? '' : ' gone'}`} label={S.previousArea} onClick={() => before && go(before)}>
          <IconArt icon="arrow" back />
        </BigButton>
        <BigButton className="main" label={S.play} onClick={() => onPlay(area)}>{S.play}</BigButton>
        <BigButton className={`icon${after ? '' : ' gone'}${isNew ? ' new-area' : ''}`} label={S.nextArea} onClick={() => after && go(after)}>
          <IconArt icon="arrow" />
        </BigButton>
      </div>
      {fresh && <Confetti delay={0.3} />}
    </div>
  )
}

/** `turn`: when it is glad about having been found, one after the other; -1 for not at all. */
function Resident({ animal, finds, turn }: { animal: Animal; finds: Finds; turn: number }) {
  const { controls, rejoice } = useJoy(animal)
  const home = isHome(finds, animal)
  const known = LANGS.filter((lang) => findsOf(finds, animal, lang) > 0)
  useEffect(() => {
    if (turn < 0) return
    const timer = setTimeout(rejoice, 500 + turn * 450)
    return () => clearTimeout(timer)
    // Once, on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn])
  const press = usePress(() => {
    if (!home) return playFidget()
    say(...known.map((lang) => nameVoice(animal, lang)))
    playCry(animal, 0.4 + known.length * 0.65)
    rejoice()
  })
  return (
    <li>
      <button type="button" className={`resident${home ? '' : ' hiding'}`} data-animal={animal} aria-label={home ? nameOf(animal, 'ja') : S.hidden} {...press}>
        <motion.span className="resident-art" animate={controls}>
          <AnimalArt animal={animal} shadow={!home} />
        </motion.span>
        <span className="sign">
          {home ? known.map((lang) => <span key={lang} lang={lang}>{nameOf(animal, lang)}</span>) : <span>?</span>}
        </span>
      </button>
    </li>
  )
}
