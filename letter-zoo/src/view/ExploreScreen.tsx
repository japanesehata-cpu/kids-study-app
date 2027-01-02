import { useEffect, useRef, useState } from 'react'
import { findsOf, nameOf, type Animal, type Finds, type Lang } from '../rules/animals'
import { isDone, type Board, type Word } from '../rules/board'
import { shownLetters, type Round } from '../rules/round'
import { pointsFor, scoreOf } from '../rules/score'
import { AnimalCard } from './AnimalCard'
import { LetterBoard } from './LetterBoard'
import { POP_MS, PopOut } from './PopOut'
import { ScoreTag } from './ScoreTag'
import { ZooHeader } from './ZooHeader'
import { placeStyle } from './pictures'
import { playCry, playFidget, playFound, playLetGo, playLetter, playNear, playTurn } from './sounds'
import { useHelp } from './useHelp'
import { letterVoice, nameVoice, say } from './voice'

const PEEK_MS = 3000

interface Props {
  round: Round
  board: Board
  finds: Finds
  /** The very first round: the hand shows how it is done. */
  first: boolean
  onFind: (index: number, helped: boolean) => void
  /** After everybody has been found and seen. */
  onDone: () => void
  onHome: () => void
}

/** One board. Give it a new key for the next. */
export function ExploreScreen({ round, board, finds, first, onFind, onDone, onHome }: Props) {
  // The spelling fades with every find; it must not fade while this one is being found.
  const [before] = useState(finds)
  const [popped, setPopped] = useState<{ word: Word; points: number; id: number } | null>(null)
  const [peek, setPeek] = useState<{ animal: Animal; id: number } | null>(null)
  const [firstLetters, setFirstLetters] = useState<Animal[]>([])
  const [misses, setMisses] = useState(0)
  /** Whose hidden letters the card has shown. */
  const [asked, setAsked] = useState<Animal[]>([])
  /** Those whose letters have fidgeted. */
  const [fidgeted, setFidgeted] = useState<Word[]>([])
  const done = isDone(board)
  const left = board.words.filter((w) => !w.found)
  const lesson = first && left.length === board.words.length && round.at === 0
  const help = useHelp(`${left.length}`, misses, lesson)
  // Help is gone as soon as a finger comes down; that it was there has to be kept.
  const isSame = (a: Word, b: Word) => a.animal === b.animal && a.lang === b.lang
  if (help > 0 && !lesson && left[0] && !fidgeted.some((w) => isSame(w, left[0]))) setFidgeted([...fidgeted, left[0]])

  const finish = useRef(onDone)
  useEffect(() => {
    finish.current = onDone
  })
  useEffect(() => {
    if (!done) return
    const timer = setTimeout(() => finish.current(), POP_MS + 300)
    return () => clearTimeout(timer)
  }, [done])
  useEffect(() => {
    if (round.at > 0) playTurn()
  }, [round.at])
  useEffect(() => {
    if (help === 1) playFidget()
  }, [help])
  useEffect(() => {
    if (!popped) return
    const timer = setTimeout(() => setPopped(null), POP_MS)
    return () => clearTimeout(timer)
  }, [popped])
  useEffect(() => {
    if (!peek) return
    const timer = setTimeout(() => setPeek(null), PEEK_MS)
    return () => clearTimeout(timer)
  }, [peek])

  const find = (index: number) => {
    const word = board.words[index]
    const letters = [...nameOf(word.animal, word.lang)]
    say(letterVoice(letters[letters.length - 1]), nameVoice(word.animal, word.lang))
    playFound(word.animal)
    const helped = asked.includes(word.animal) || fidgeted.some((w) => isSame(w, word))
    setPopped((p) => ({ word, points: pointsFor(word, finds, round.run, helped), id: (p?.id ?? 0) + 1 }))
    setMisses(0)
    onFind(index, helped)
  }
  const animals = [...new Set(board.words.map((w) => w.animal))]
  const wordsOf = (animal: Animal) => board.words.filter((w) => w.animal === animal)
  const lookOf = (animal: Animal) => {
    const words = wordsOf(animal)
    if (words.some((w) => w.found) || words.every((w) => w.lang === 'en')) return 'animal'
    return round.kind === 'secret' ? 'secret' : 'shadow'
  }
  const shown = (animal: Animal, lang: Lang) => {
    const name = nameOf(animal, lang)
    if (lang === 'ja') return [...name].map((_, i) => i === 0 && firstLetters.includes(animal))
    return peek?.animal === animal ? [...name].map(() => true) : shownLetters(name, findsOf(before, animal, 'en'))
  }
  const ask = (animal: Animal) => setAsked((all) => (all.includes(animal) ? all : [...all, animal]))
  const tapCard = (animal: Animal) => {
    const words = wordsOf(animal)
    const next = words.find((w) => !w.found) ?? words[words.length - 1]
    if (next.found) say(...words.map((w) => nameVoice(animal, w.lang)))
    else if (next.lang === 'en') {
      say(nameVoice(animal, 'en'))
      if (shown(animal, 'en').includes(false)) ask(animal)
      setPeek((p) => ({ animal, id: (p?.id ?? 0) + 1 }))
    } else {
      playCry(animal)
      ask(animal)
      setFirstLetters((all) => (all.includes(animal) ? all : [...all, animal]))
    }
  }

  return (
    <div className="screen explore" data-kind={round.kind}>
      <span className="place" style={placeStyle(round.area)} aria-hidden="true" />
      <ZooHeader onHome={onHome}>
        <ScoreTag score={scoreOf(round)} />
      </ZooHeader>
      <div className="cards" data-count={animals.length}>
        {animals.map((animal) => (
          <AnimalCard key={animal} animal={animal} words={wordsOf(animal)} look={lookOf(animal)} shown={(lang) => shown(animal, lang)} onTap={() => tapCard(animal)} />
        ))}
      </div>
      <div className="board-place">
        <div className="board-frame" style={{ '--cols': board.cols, '--rows': board.rows } as React.CSSProperties}>
          <LetterBoard
            board={board} help={help} helpPath={left[0]?.path ?? null}
            onLetter={(letter, count) => {
              say(letterVoice(letter))
              playLetter(count)
            }}
            onFind={find}
            onNear={() => {
              playNear()
              setMisses((n) => n + 1)
            }}
            onMiss={() => {
              playLetGo()
              setMisses((n) => n + 1)
            }}
          />
          {popped && <PopOut key={popped.id} board={board} word={popped.word} points={popped.points} />}
        </div>
      </div>
    </div>
  )
}
