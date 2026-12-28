import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { MotionConfig } from 'framer-motion'
import type { AnswerRecord, Category, Level, ProgressState, SetResult } from './domain/types'
import { applySetResult, createInitialProgress, loadProgress, persistProgress } from './domain/progress'
import { GAME_PICKS, isQuizPick, MAIN_CATEGORY, type GamePick, type MojiScript, type PickSubject } from './domain/gamePicks'
import type { ClockMode } from './domain/questionGenerators/clock'
import type { SudokuMode } from './domain/questionGenerators/sudoku'
import type { KanjiGrade } from './domain/kanjiBank'
import { I18nProvider } from './i18n/I18nContext'
import { HomeScreen } from './screens/HomeScreen'
import { MojiEntryScreen } from './screens/MojiEntryScreen'
import { KanjiTraceScreen } from './screens/KanjiTraceScreen'
import { WordTraceScreen } from './screens/WordTraceScreen'
import { GamePickScreen } from './screens/GamePickScreen'
import { HandwritingScreen } from './screens/HandwritingScreen'
import { KanaTraceScreen } from './screens/KanaTraceScreen'
import { AlphabetTraceScreen } from './screens/AlphabetTraceScreen'
import { QuizScreen } from './screens/QuizScreen'
import { ResultScreen } from './screens/ResultScreen'
import { ParentGate } from './screens/ParentGate'
import { ProgressScreen } from './screens/ProgressScreen'
import { FitToViewport } from './components/FitToViewport'
import { FloatingBackdrop } from './components/FloatingBackdrop'
import { AppErrorBoundary } from './components/AppErrorBoundary'
import { setBgmMode } from './lib/bgm'
import { stopSpeaking } from './lib/tts'
import { setAtSafePoint } from './lib/appUpdate'
import { lastPointer } from './lib/pointer'

// Screens where the child is answering or writing — BGM drops to a quiet background level
// there so it never competes with thinking (see bgm.ts).
const FOCUS_SCREENS: ReadonlySet<Screen['name']> = new Set([
  'quiz',
  'handwriting',
  'handwritingTrace',
  'kanjiTrace',
  'wordTrace',
])

/** Nobody is asked how many: もういちど on the result screen is how to play on. */
const SET_SIZE = 5

type Screen =
  | { name: 'home' }
  | { name: 'mojiEntry' }
  | { name: 'kanjiTrace'; grade: KanjiGrade }
  | { name: 'wordTrace' }
  | { name: 'gamePick'; subject: PickSubject }
  | { name: 'handwriting'; category: 'hiragana' | 'katakana' | 'alphabet' }
  | { name: 'handwritingTrace'; category: 'hiragana' | 'katakana' | 'alphabet' }
  | { name: 'quiz'; category: Category; level: Level; setSize: number; clockMode?: ClockMode; sudokuMode?: SudokuMode }
  | {
      name: 'result'
      category: Category
      level: Level
      setSize: number
      clockMode?: ClockMode
      sudokuMode?: SudokuMode
      result: SetResult
    }
  | { name: 'parentGate' }
  | { name: 'progress' }

/** The category whose room a screen is in: its color and pictures fill the backdrop. */
function roomOf(screen: Screen, kanjiGrade: KanjiGrade): Category | null {
  switch (screen.name) {
    case 'quiz':
    case 'result':
    case 'handwriting':
    case 'handwritingTrace':
      return screen.category
    case 'gamePick':
      return MAIN_CATEGORY[screen.subject === 'kanji' && kanjiGrade === 2 ? 'kanji2' : screen.subject]
    case 'mojiEntry':
      return 'hiragana'
    case 'kanjiTrace':
      return 'kanji'
    case 'wordTrace':
      return 'englishSpelling'
    default:
      return null
  }
}

function AppContent({ onRoomChange }: { onRoomChange: (category: Category | null) => void }) {
  const [progress, setProgress] = useState<ProgressState>(() => loadProgress())
  const [screen, setScreen] = useState<Screen>({ name: 'home' })
  // Remembered across visits to かんじ's 見本選び (which remounts each time) so a child
  // working on grade 2 isn't bounced back to grade 1 every time they return.
  const [kanjiGrade, setKanjiGrade] = useState<KanjiGrade>(1)
  // Every screen below Home keeps a "もどる" (back one step) button alongside "ホームへ" (go
  // straight home) — this stack is what makes "one step back" actually mean the screen the
  // player came from, not always Home, e.g. Quiz -> 見本選び, or
  // 見本選び -> MojiEntry when that's how a script was reached.
  const [, setHistory] = useState<Screen[]>([])

  useEffect(() => {
    persistProgress(progress)
  }, [progress])

  useEffect(() => {
    setBgmMode(FOCUS_SCREENS.has(screen.name) ? 'focus' : 'normal')
    setAtSafePoint(screen.name === 'home')
  }, [screen.name])

  const room = roomOf(screen, kanjiGrade)
  useEffect(() => onRoomChange(room), [room, onRoomChange])

  // A double tap on any navigation button (a level, ←, ⌂, a result-screen button) used to
  // fire twice before the first navigation rendered: pushing the same screen onto the
  // history twice, or going back two screens instead of one. Navigation is ignored until
  // the screen it started has actually rendered.
  const navLockRef = useRef(false)
  useEffect(() => {
    navLockRef.current = false
  }, [screen])

  // Which way the next screen enters (see theme.css's .screen[data-nav]): forward slides in
  // from the right, back from the left, and leaving Home "opens" the new screen out of the
  // card that was tapped. Set before paint so the very first frame already uses it.
  const navKindRef = useRef<'forward' | 'back' | 'open' | 'swap'>('swap')
  // The previous screen's voice stops the moment the screen changes (F-08). A layout effect,
  // so it runs before the new screen's own passive effects start that screen's speech.
  const firstScreenRef = useRef(true)
  useLayoutEffect(() => {
    if (firstScreenRef.current) {
      firstScreenRef.current = false
      return
    }
    stopSpeaking()
  }, [screen])
  useLayoutEffect(() => {
    const el = document.querySelector<HTMLElement>('.fit-viewport-inner > .screen')
    if (!el) return
    const kind = navKindRef.current
    const inner = el.parentElement
    if (kind === 'open' && lastPointer && inner) {
      // Measured against the (never-animated) FitToViewport wrapper plus the screen's own
      // layout offset — the screen's own rect is already mid-animation here.
      const r = inner.getBoundingClientRect()
      const scale = inner.offsetWidth ? r.width / inner.offsetWidth : 1
      const x = (lastPointer.x - r.left) / scale - el.offsetLeft
      const y = (lastPointer.y - r.top) / scale - el.offsetTop
      el.style.transformOrigin = `${x}px ${y}px`
    }
    el.dataset.nav = kind
  }, [screen])

  function acquireNavLock(): boolean {
    if (navLockRef.current) return false
    navLockRef.current = true
    return true
  }

  function navigate(next: Screen) {
    if (!acquireNavLock()) return
    navKindRef.current = screen.name === 'home' ? 'open' : 'forward'
    setHistory((h) => [...h, screen])
    setScreen(next)
  }

  /** Swaps the current screen without growing the history — for quiz → result and
   * result → retry, so ← from either still means "back to level select" rather than
   * reopening a finished quiz or a stale result. */
  function replace(next: Screen) {
    if (!acquireNavLock()) return
    navKindRef.current = 'swap'
    setScreen(next)
  }

  function goBack() {
    if (!acquireNavLock()) return
    navKindRef.current = 'back'
    setHistory((h) => {
      if (h.length === 0) {
        setScreen({ name: 'home' })
        return h
      }
      setScreen(h[h.length - 1])
      return h.slice(0, -1)
    })
  }

  function goHome() {
    if (!acquireNavLock()) return
    navKindRef.current = 'back'
    setHistory([])
    setScreen({ name: 'home' })
  }

  function handleQuizComplete(
    category: Category,
    level: Level,
    setSize: number,
    answers: AnswerRecord[],
    clockMode?: ClockMode,
    sudokuMode?: SudokuMode,
  ) {
    const { progress: nextProgress, result } = applySetResult(category, level, progress, answers)
    setProgress(nextProgress)

    replace({
      name: 'result',
      category,
      level,
      setSize,
      clockMode,
      sudokuMode,
      result,
    })
  }

  function handleRestart() {
    setProgress(createInitialProgress())
    setKanjiGrade(1)
    goHome()
  }

  function openPick(subject: PickSubject, pick: GamePick) {
    if (isQuizPick(pick)) {
      const { category, level, clockMode, sudokuMode } = pick
      // A 9×9 board is one big puzzle, not a set of small questions.
      navigate({ name: 'quiz', category, level, setSize: sudokuMode === 'classic' ? 1 : SET_SIZE, clockMode, sudokuMode })
    } else if (pick.open === 'sudokuClassic') {
      navigate({ name: 'gamePick', subject: 'sudokuClassic' })
    } else if (subject === 'english') {
      navigate({ name: 'wordTrace' })
    } else if (subject === 'kanji' || subject === 'kanji2') {
      navigate({ name: 'kanjiTrace', grade: kanjiGrade })
    } else {
      const category = subject as MojiScript
      navigate(pick.open === 'trace' ? { name: 'handwritingTrace', category } : { name: 'handwriting', category })
    }
  }

  function renderScreen() {
    switch (screen.name) {
      case 'home':
        return (
          <HomeScreen
            onSelectCategory={(category) => {
              // counting has no ★ levels at all (助数詞 redesign — see CATEGORY_MAX_LEVEL), so
              // there is nothing to pick.
              if (category === 'counting') navigate({ name: 'quiz', category, level: 1, setSize: SET_SIZE })
              else if (category in GAME_PICKS) navigate({ name: 'gamePick', subject: category as PickSubject })
            }}
            onOpenEnglishEntry={() => navigate({ name: 'gamePick', subject: 'english' })}
            onOpenMojiEntry={() => navigate({ name: 'mojiEntry' })}
            onOpenKanjiEntry={() => navigate({ name: 'gamePick', subject: 'kanji' })}
            onOpenParentGate={() => navigate({ name: 'parentGate' })}
          />
        )
      case 'mojiEntry':
        return (
          <MojiEntryScreen
            onSelect={(script) => navigate({ name: 'gamePick', subject: script })}
            onBack={goBack}
            onHome={goHome}
          />
        )
      case 'kanjiTrace':
        return <KanjiTraceScreen key={screen.grade} grade={screen.grade} onBack={goBack} onHome={goHome} />
      case 'wordTrace':
        return <WordTraceScreen onBack={goBack} onHome={goHome} />
      case 'gamePick': {
        const subject = screen.subject === 'kanji' && kanjiGrade === 2 ? 'kanji2' : screen.subject
        return (
          <GamePickScreen
            // The 9×9 boards' picks open from ろんり's: a new screen, not the same one changed.
            key={screen.subject}
            subject={subject}
            progress={progress}
            onPick={(pick) => openPick(subject, pick)}
            onChangeGrade={setKanjiGrade}
            onBack={goBack}
            onHome={goHome}
          />
        )
      }
      case 'handwriting':
        return <HandwritingScreen category={screen.category} onBack={goBack} onHome={goHome} />
      case 'handwritingTrace':
        return screen.category === 'alphabet' ? (
          <AlphabetTraceScreen onBack={goBack} onHome={goHome} />
        ) : (
          <KanaTraceScreen category={screen.category} onBack={goBack} onHome={goHome} />
        )
      case 'quiz':
        return (
          <QuizScreen
            category={screen.category}
            level={screen.level}
            setSize={screen.setSize}
            clockMode={screen.clockMode}
            sudokuMode={screen.sudokuMode}
            progress={progress}
            onComplete={(answers) =>
              handleQuizComplete(
                screen.category,
                screen.level,
                screen.setSize,
                answers,
                screen.clockMode,
                screen.sudokuMode,
              )
            }
            onExit={goBack}
            onHome={goHome}
          />
        )
      case 'result':
        return (
          <ResultScreen
            result={screen.result}
            onRetry={() =>
              replace({
                name: 'quiz',
                category: screen.category,
                level: screen.level,
                setSize: screen.setSize,
                clockMode: screen.clockMode,
                sudokuMode: screen.sudokuMode,
              })
            }
            onBack={goBack}
            onBackHome={goHome}
          />
        )
      case 'parentGate':
        return (
          <ParentGate
            onSuccess={() => navigate({ name: 'progress' })}
            onCancel={goBack}
            onHome={goHome}
          />
        )
      case 'progress':
        // ProgressScreen's single button always meant "go straight home" (it isn't one of
        // the もどる/ホームへ pairs added elsewhere) — goBack() would instead reopen
        // ParentGate's math challenge, which is a worse experience, not a genuine "back".
        return <ProgressScreen progress={progress} onBack={goHome} onRestart={handleRestart} />
    }
  }

  return renderScreen()
}

function App() {
  const [room, setRoom] = useState<Category | null>(null)
  return (
    // reducedMotion="never": the flourishes (mascots, はなまる, the medal) play even with the
    // phone's "reduce motion" setting on, which is often on for iPhones — without them the app
    // loses most of its fun (docs/development-guidelines.md 子ども向けの UI の規則). Only the
    // screen slide is stopped for that setting (theme.css).
    <MotionConfig reducedMotion="never">
      <I18nProvider>
        <FloatingBackdrop category={room} />
        <FitToViewport>
          <AppErrorBoundary>{(resetKey) => <AppContent key={resetKey} onRoomChange={setRoom} />}</AppErrorBoundary>
        </FitToViewport>
      </I18nProvider>
    </MotionConfig>
  )
}

export default App
