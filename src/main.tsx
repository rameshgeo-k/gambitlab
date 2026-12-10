import { App as NativeApp } from '@capacitor/app'
import { Capacitor, type PluginListenerHandle } from '@capacitor/core'
import { Chess, type Square } from 'chess.js'
import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Board, names, pieceImage, type Piece } from './board'
import { lessonGame, lessons, opening, type Lesson } from './curriculum'
import { initialLearning, readLearning, saveLearning, type Learning, type Mistake } from './learning'
import { readProgress, saveProgress } from './progress'
import { Heading, Library, Mistakes, ProgressScreen, Recommendation, Row, Section, responses, tabs, type Page, type Response, type Tab } from './prototype'
import { boardThemes, defaultThemes, pieceThemes, readThemes, saveThemes, type Themes } from './themes'
import './style.css'

const lessonPage = (item: Lesson): Page => item.id === 'trap' ? 'trap' : item.id === 'defense' ? 'defense' : 'lesson'
const sideName = (side: 'w' | 'b') => side === 'w' ? 'White' : 'Black'
const boardPages: Page[] = ['lesson', 'trap', 'defense', 'computer', 'analysis', 'unexpected', 'variations']
const licenseNames = ['chess.js', 'react', 'react-dom', 'scheduler', 'capacitor-core', 'capacitor-android', 'capacitor-app', 'capacitor-preferences']
type ReviewPosition = Pick<Mistake, 'fen' | 'played' | 'expected'> & { source: 'lesson' | 'opponent' }

function GambitLab() {
  const [stack, setStack] = useState<Page[]>(['home'])
  const page = stack[stack.length - 1]
  const [lesson, setLesson] = useState<Lesson>(lessons[0])
  const [plies, setPlies] = useState(0)
  const [response, setResponse] = useState<Response>('accepted')
  const [step, setStep] = useState(0)
  const [seed, setSeed] = useState<Response>('accepted')
  const [review, setReview] = useState<ReviewPosition | null>(null)
  const [player, setPlayer] = useState<'w' | 'b'>('w')
  const [played, setPlayed] = useState<string[]>([])
  const [selected, setSelected] = useState<Square | null>(null)
  const [promotion, setPromotion] = useState<{ from: Square; to: Square } | null>(null)
  const [message, setMessage] = useState('')
  const [tone, setTone] = useState<'good' | 'warn' | 'neutral'>('neutral')
  const [completed, setCompleted] = useState<string[]>([])
  const [themes, setThemes] = useState(defaultThemes)
  const [learning, setLearning] = useState(initialLearning)
  const learningRef = useRef(initialLearning)
  const [ready, setReady] = useState(false)
  const [progressReady, setProgressReady] = useState(false)
  const [storageIssue, setStorageIssue] = useState('')
  const [active, setActive] = useState(true)
  const [thinking, setThinking] = useState(false)
  const [engineFailed, setEngineFailed] = useState(false)
  const workerRef = useRef<Worker | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const writes = useRef(Promise.resolve())
  const isLesson = page === 'lesson' || page === 'trap' || page === 'defense'
  const playable = page === 'analysis' || page === 'computer' || page === 'unexpected'
  const isBoard = boardPages.includes(page)
  const game = isLesson || page === 'complete' ? lessonGame(lesson, plies)
    : new Chess(page === 'unexpected' && review ? review.fen : undefined)
  if (page === 'variations') for (const san of responses[response].moves.slice(0, step)) game.move(san)
  if (playable) {
    if (page !== 'unexpected' || !review) for (const san of responses[seed].moves) game.move(san)
    for (const san of played) game.move(san)
  }
  const history = game.history({ verbose: true })
  const last = history[history.length - 1]
  const total = lessons.filter(item => completed.includes(item.id)).length
  const nextLesson = lessons.find(item => !completed.includes(item.id)) ?? lessons[0]
  const checkpoint = learning.checkpoint
  const resumeLesson = lessons.find(item => item.id === checkpoint?.lesson)
  const finished = game.isGameOver()
  const turnLabel = game.isCheckmate() ? 'Checkmate' : game.isDraw() ? 'Draw'
    : `${sideName(game.turn())} to move${game.isCheck() ? ' · Check' : ''}`

  function feedback(value: string, kind: typeof tone = 'neutral') {
    setMessage(value)
    setTone(kind)
  }

  function stopAnalysis() {
    workerRef.current?.terminate()
    workerRef.current = null
    window.clearTimeout(timer.current)
    setThinking(false)
  }

  function clearInteraction() {
    stopAnalysis()
    setSelected(null)
    setPromotion(null)
    setEngineFailed(false)
    feedback('')
  }

  function changePage(next: Page, replace = false) {
    clearInteraction()
    setStack(current => replace ? [...current.slice(0, -1), next] : [...current, next])
    window.scrollTo(0, 0)
  }

  function selectTab(tab: Tab) {
    clearInteraction()
    setStack([tab])
    window.scrollTo(0, 0)
  }

  function back() {
    if (promotion) {
      setPromotion(null)
    } else if (stack.length > 1) {
      clearInteraction()
      setStack(current => current.slice(0, -1))
      window.scrollTo(0, 0)
    } else if (page !== 'home') {
      selectTab('home')
    } else if (Capacitor.isNativePlatform()) {
      void NativeApp.minimizeApp()
    }
  }

  const backRef = useRef(back)
  backRef.current = back

  useEffect(() => {
    let alive = true
    void Promise.allSettled([readProgress(), readThemes(), readLearning()]).then(([progress, appearance, prototype]) => {
      if (!alive) return
      if (progress.status === 'fulfilled') {
        setCompleted(progress.value)
        setProgressReady(true)
      }
      if (appearance.status === 'fulfilled') setThemes(appearance.value)
      if (prototype.status === 'fulfilled') {
        learningRef.current = prototype.value
        setLearning(prototype.value)
      }
      if ([progress, appearance, prototype].some(result => result.status === 'rejected')) {
        setStorageIssue('Some local data could not be loaded. Restart to retry.')
      }
      setReady(true)
    })
    return () => { alive = false }
  }, [])

  useEffect(() => {
    document.documentElement.dataset.appearance = learning.appearance
  }, [learning.appearance])

  useEffect(() => {
    for (const color of ['w', 'b'] as const) {
      for (const piece of Object.keys(names) as Piece[]) {
        const image = new Image()
        image.src = pieceImage(color, piece, themes.pieces)
      }
    }
  }, [themes.pieces])

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    let disposed = false
    const handles: PluginListenerHandle[] = []
    const keep = (handle: PluginListenerHandle) => {
      if (disposed) void handle.remove()
      else handles.push(handle)
    }
    void NativeApp.addListener('backButton', () => backRef.current()).then(keep)
    void NativeApp.addListener('appStateChange', ({ isActive }) => {
      if (!isActive) stopAnalysis()
      setActive(isActive)
    }).then(keep)
    return () => {
      disposed = true
      for (const handle of handles) void handle.remove()
      workerRef.current?.terminate()
      window.clearTimeout(timer.current)
    }
  }, [])

  function persist(write: () => Promise<void>) {
    writes.current = writes.current.then(write).catch(() => {
      setStorageIssue('A change could not be saved locally.')
    })
  }

  function updateLearning(change: Partial<Learning>) {
    const next = { ...learningRef.current, ...change }
    learningRef.current = next
    setLearning(next)
    persist(() => saveLearning(next))
  }

  function updateThemes(next: Themes) {
    setThemes(next)
    persist(() => saveThemes(next))
  }

  function start(item: Lesson, at = 0, replace = false) {
    setLesson(item)
    setPlies(at)
    if (!completed.includes(item.id)) updateLearning({ checkpoint: { lesson: item.id, plies: at } })
    changePage(lessonPage(item), replace)
  }

  function openBoard(next: 'analysis' | 'computer', branch: Response = 'accepted') {
    setSeed(branch)
    setPlayed([])
    changePage(next)
  }

  function openReview(item: Mistake) {
    setReview({ ...item, source: 'lesson' })
    setPlayed([])
    changePage('unexpected')
  }

  function openOpponentDeviation() {
    const position = new Chess()
    for (const san of opening.moves.slice(0, 6)) position.move(san)
    setReview({ fen: position.fen(), played: 'Nf3', expected: 'Nxc6', source: 'opponent' })
    setPlayed(['Nf3'])
    changePage('unexpected')
  }

  function commit(from: Square, to: Square, piece?: Piece) {
    const fen = game.fen()
    const move = game.move({ from, to, promotion: piece })
    setPromotion(null)
    setSelected(null)
    stopAnalysis()
    if (playable) {
      setPlayed([...played, move.san])
      setEngineFailed(false)
      feedback(`Played ${move.san}.`)
      return
    }
    const expected = lesson.line[plies]
    if (move.san !== expected) {
      const mistake = { lesson: lesson.id, fen, played: move.san, expected }
      const list = learningRef.current.mistakes
      if (!list.some(item => item.fen === fen && item.played === move.san)) {
        updateLearning({ mistakes: [mistake, ...list].slice(0, 50) })
      }
      feedback(`${move.san} is legal. Try a move that fits the lesson, or review this deviation.`, 'warn')
      return
    }
    const next = Math.min(plies + 2, lesson.line.length)
    setPlies(next)
    if (next === lesson.line.length) {
      if (!completed.includes(lesson.id)) {
        const updated = [...completed, lesson.id]
        setCompleted(updated)
        persist(() => saveProgress(updated))
      }
      if (learningRef.current.checkpoint?.lesson === lesson.id) updateLearning({ checkpoint: undefined })
      changePage('complete', true)
    } else {
      if (!completed.includes(lesson.id)) updateLearning({ checkpoint: { lesson: lesson.id, plies: next } })
      feedback(`Correct: ${move.san}. Opponent replies ${lesson.line[plies + 1]}.`, 'good')
    }
  }

  function tap(square: Square) {
    if (promotion || finished || (page === 'computer' && game.turn() !== player)) return
    const piece = game.get(square)
    if (square === selected) setSelected(null)
    else if (piece?.color === game.turn()) setSelected(square)
    else if (selected) {
      const options = game.moves({ square: selected, verbose: true }).filter(move => move.to === square)
      if (options.some(move => move.promotion)) setPromotion({ from: selected, to: square })
      else if (options.length) commit(selected, square)
      else feedback('That destination is unavailable for this piece.', 'warn')
    }
  }

  function requestEngine(fen: string, playMove: boolean) {
    stopAnalysis()
    setEngineFailed(false)
    setThinking(true)
    feedback(playMove ? 'Computer is thinking…' : 'Engine analysing…')
    function unavailable(text: string) {
      stopAnalysis()
      setEngineFailed(true)
      feedback(text, 'warn')
    }
    try {
      const worker = new Worker(new URL('./engine.worker.ts', import.meta.url), { type: 'module' })
      workerRef.current = worker
      worker.onmessage = ({ data }) => {
        if (workerRef.current !== worker) return
        if (data.error || (playMove && !data.best)) {
          unavailable('Engine unavailable. Try again.')
          return
        }
        stopAnalysis()
        if (playMove) setPlayed(history => [...history, data.best])
        feedback(data.best ? `${playMove ? 'Computer played' : 'Engine suggests'} ${data.best}.` : 'No legal move.')
      }
      worker.onerror = () => unavailable('Engine unavailable. Try again.')
      timer.current = window.setTimeout(() => unavailable('Engine timed out. Try again.'), 5000)
      worker.postMessage(fen)
    } catch {
      unavailable('Engine unavailable. Try again.')
    }
  }

  const computerFen = page === 'computer' && !finished && game.turn() !== player ? game.fen() : null
  useEffect(() => {
    if (computerFen && active && !engineFailed) requestEngine(computerFen, true)
  }, [computerFen, active, engineFailed])

  const activeTab = stack[0]
  const heading = isLesson ? lesson.title : page === 'computer' ? 'Computer practice'
    : page === 'unexpected' ? 'Unexpected move analysis' : page === 'variations' ? 'Opponent variations' : 'Position analysis'
  const lastMistake = learning.mistakes.find(item => item.lesson === lesson.id && item.fen === game.fen())
  const boardFeedback = message || (isLesson ? lesson.goal : page === 'variations' ? responses[response].description
    : page === 'unexpected' && review ? (review.source === 'opponent'
      ? `White chose ${review.played} instead of ${review.expected}. Try a reply as Black.`
      : `Played ${review.played}. Lesson move: ${review.expected}.`)
    : page === 'computer' ? `You play ${sideName(player)}. The local engine plays the other side.`
    : 'Play both sides or request a local move suggestion.')
  const boardSide = isLesson ? lesson.side : page === 'computer' ? player : page === 'unexpected' && review
    ? (review.source === 'opponent' || review.fen.split(' ')[1] === 'b' ? 'b' : 'w') : 'w'

  function showVariations() {
    setResponse('accepted')
    setStep(responses.accepted.moves.length)
    changePage('variations')
  }

  return <main className={`app-shell${isBoard ? ' is-board' : ''}`}>
    <header className="app-header">
      {stack.length > 1 && <button className="back" aria-label="Go back" onClick={back}>‹</button>}
      <strong className="brand">GambitLab</strong>
      <button className="header-settings" disabled={page === 'settings'} onClick={() => changePage('settings')}>Settings</button>
    </header>

    <div className="screen" key={page}>
    {page === 'home' && <>
      <Heading title={resumeLesson || total ? 'Continue learning' : 'Learn the Stafford Gambit'} detail="Learn the idea, practise the moves, and review what you miss." />
      <div className="home-board">
        <Board game={lessonGame(lessons[2], 0)} side="w" selected={null} themes={themes} />
      </div>
      <button className="primary full" disabled={!progressReady} onClick={() => start(resumeLesson ?? nextLesson, checkpoint?.plies)}>
        {resumeLesson ? `Resume ${resumeLesson.title}` : total ? nextLesson.title : 'Start first lesson'}
      </button>
      <Row title="View Stafford Gambit" detail={`${total} of ${lessons.length} lessons complete`} onClick={() => changePage('opening')} />
      <Row title="Find a practice path" onClick={() => changePage('recommend')} />
    </>}

    {page === 'library' && <Library open={() => changePage('opening')} compare={() => changePage('compare')} completed={total === lessons.length} />}

    {page === 'opening' && <>
      <Heading title={opening.name} detail={opening.eco} />
      <p>{opening.intro}</p>
      <p className="notation">1. e4 e5 2. Nf3 Nf6 3. Nxe5 Nc6 4. Nxc6 dxc6</p>
      <Section title="Guided training">{lessons.map(item => <Row key={item.id} title={item.title}
        detail={`Play as ${sideName(item.side)}${completed.includes(item.id) ? ' · Complete' : ''}`}
        disabled={!progressReady} onClick={() => start(item)} />)}</Section>
      <Section title="Explore">
        <Row title="Opponent variations" detail="Accepted and declined responses" onClick={showVariations} />
        <Row title="Position analysis" detail="Play both sides from the opening" onClick={() => openBoard('analysis')} />
        <Row title="Gambit comparison" onClick={() => changePage('compare')} />
      </Section>
    </>}

    {isBoard && <>
      <Heading title={heading} />
      {page === 'variations' && <div className="segmented" aria-label="Response">
        {(['accepted', 'declined'] as const).map(branch => <button key={branch} aria-pressed={branch === response}
          onClick={() => { setResponse(branch); setStep(responses[branch].moves.length) }}>{responses[branch].title}</button>)}
      </div>}
      <div className="board-context" data-tone={tone} role="status">
        <strong>{thinking ? 'Analysing' : turnLabel}</strong><span>{boardFeedback}</span>
      </div>
      <Board game={game} side={boardSide} selected={selected} onTap={isLesson || playable ? tap : undefined}
        themes={themes} last={last ? [last.from, last.to] : undefined} />
      <div className="board-tools">
        {promotion && <div className="actions" role="group" aria-label="Choose promotion piece">
          {(['q', 'r', 'b', 'n'] as const).map(piece => <button key={piece} className="secondary"
            onClick={() => commit(promotion.from, promotion.to, piece)}>{names[piece]}</button>)}
        </div>}
        {!promotion && isLesson && <div className="actions">
          <button className="primary" onClick={() => feedback(lesson.hints[plies / 2])}>Hint</button>
          <button className="secondary" onClick={() => start(lesson, 0, true)}>Restart</button>
          {lastMistake && <button className="secondary" onClick={() => openReview(lastMistake)}>Review deviation</button>}
        </div>}
        {!promotion && (page === 'analysis' || page === 'unexpected') && <div className="actions">
          <button className="primary" disabled={thinking || finished} onClick={() => requestEngine(game.fen(), false)}>{engineFailed ? 'Retry engine' : 'Suggest move'}</button>
          {page === 'unexpected' && review && !played.length &&
            <button className="secondary" onClick={() => {
              clearInteraction()
              setPlayed([review.played])
              feedback(`Replayed ${review.played}. Try a reply or ask the engine.`)
            }}>Replay deviation</button>}
          <button className="secondary" disabled={!played.length} onClick={() => { clearInteraction(); setPlayed(played.slice(0, -1)) }}>Undo</button>
          <button className="secondary" disabled={!played.length} onClick={() => { clearInteraction(); setPlayed([]) }}>Reset</button>
        </div>}
        {!promotion && page === 'computer' && <div className="actions">
          {engineFailed && <button className="primary" onClick={() => setEngineFailed(false)}>Retry engine</button>}
          <button className="secondary" disabled={!played.length} onClick={() => {
            clearInteraction()
            setPlayed(played.slice(0, Math.max(0, played.length - (game.turn() === player ? 2 : 1))))
          }}>Undo turn</button>
          <button className="secondary" onClick={() => { clearInteraction(); setPlayed([]) }}>Restart</button>
        </div>}
        {page === 'variations' && <div className="actions">
          <button className="secondary" aria-label="Previous move" disabled={!step} onClick={() => setStep(step - 1)}>‹</button>
          <span className="move-step" aria-live="polite">{last?.san ?? 'Start'} · {step}/{responses[response].moves.length}</span>
          <button className="secondary" aria-label="Next move" disabled={step >= responses[response].moves.length} onClick={() => setStep(step + 1)}>›</button>
          <button className="primary" onClick={() => response === 'declined'
            ? openOpponentDeviation() : openBoard('analysis', response)}>
            {response === 'declined' ? 'Analyse deviation' : 'Explore response'}
          </button>
        </div>}
      </div>
    </>}

    {page === 'complete' && <>
      <Heading title="Lesson complete" detail={lesson.title} />
      <p className="takeaway">{lesson.takeaway}</p>
      <p>{total} of {lessons.length} Stafford lessons complete.</p>
      {lessons.indexOf(lesson) < lessons.length - 1 &&
        <button className="primary full" onClick={() => start(lessons[lessons.indexOf(lesson) + 1], 0, true)}>Next lesson</button>}
      <Row title="Replay lesson" onClick={() => start(lesson, 0, true)} />
      <Row title="View learning progress" onClick={() => selectTab('progress')} />
      <Row title="Back to gambit" onClick={() => changePage('opening', true)} />
    </>}

    {page === 'practice' && <>
      <Heading title="Practice configuration" detail="Play the existing local engine from a Stafford response." />
      <label className="field">Starting position<select value={seed} onChange={event => setSeed(event.target.value as Response)}>
        <option value="accepted">Stafford accepted</option><option value="declined">Stafford declined</option>
      </select></label>
      <label className="field">Play as<select value={player} onChange={event => setPlayer(event.target.value as 'w' | 'b')}>
        <option value="w">White</option><option value="b">Black</option>
      </select></label>
      <p className="note">The bundled engine searches two plies. Difficulty selection and clocks are outside this prototype.</p>
      <button className="primary full" onClick={() => openBoard('computer', seed)}>Start computer practice</button>
      <Section title="Train a pattern">
        <Row title="Trap training" detail="Spot the queen bait" disabled={!progressReady} onClick={() => start(lessons[1])} />
        <Row title="Defensive training" detail="Defend as White" disabled={!progressReady} onClick={() => start(lessons[2])} />
        <Row title="Free position analysis" onClick={() => openBoard('analysis', seed)} />
      </Section>
    </>}

    {page === 'compare' && <>
      <Heading title="Gambit comparison" detail="Compare two Stafford responses." />
      <div className="comparison">{(['accepted', 'declined'] as const).map(branch => <Section title={responses[branch].title} key={branch}>
        <p className="notation">{responses[branch].moves.slice(6).join(' ')}</p>
        <p>{responses[branch].description}</p>
        <button className="secondary" onClick={() => openBoard('analysis', branch)}>Explore {branch}</button>
      </Section>)}</div>
      <p className="note">Cross-gambit comparison becomes available when another gambit is added.</p>
    </>}

    {page === 'recommend' && <Recommendation go={changePage} />}
    {page === 'progress' && <ProgressScreen completed={completed} learning={learning} go={changePage} />}
    {page === 'mistakes' && <Mistakes items={learning.mistakes} review={openReview} />}

    {page === 'settings' && <>
      <Heading title="Settings" />
      <fieldset className="theme-options" disabled={!ready}><legend>Appearance</legend>
        {(['dark', 'light'] as const).map(appearance => <label key={appearance}>
          <input name="appearance" type="radio" checked={learning.appearance === appearance}
            onChange={() => updateLearning({ appearance })} />{appearance === 'dark' ? 'Dark' : 'Light'}
        </label>)}
      </fieldset>
      <Row title="Board and pieces" detail={`${boardThemes[themes.board]} · ${pieceThemes[themes.pieces]}`} onClick={() => changePage('themes')} />
      <Row title="Licenses and attribution" onClick={() => changePage('credits')} />
      <p className="note">Lessons, analysis and progress work offline on this device.</p>
    </>}

    {page === 'themes' && <>
      <Heading title="Board and pieces" />
      <div className="theme-preview"><Board game={lessonGame(lessons[2], 0)} side="w" selected={null} themes={themes} /></div>
      <div className="theme-grid">
        <fieldset className="theme-options" disabled={!ready}><legend>Board</legend>
          {(Object.keys(boardThemes) as Themes['board'][]).map(board => <label key={board}>
            <input type="radio" name="board-theme" checked={themes.board === board} onChange={() => updateThemes({ ...themes, board })} />{boardThemes[board]}
          </label>)}
        </fieldset>
        <fieldset className="theme-options" disabled={!ready}><legend>Pieces</legend>
          {(Object.keys(pieceThemes) as Themes['pieces'][]).map(pieces => <label key={pieces}>
            <input type="radio" name="piece-theme" checked={themes.pieces === pieces} onChange={() => updateThemes({ ...themes, pieces })} />{pieceThemes[pieces]}
          </label>)}
        </fieldset>
      </div>
    </>}

    {page === 'credits' && <>
      <Heading title="Licenses and attribution" detail="Staunty by sadsnake1 · CC BY-NC-SA 4.0" />
      <ul className="license-list">{[
        { name: 'Staunty attribution', path: 'pieces/staunty/ATTRIBUTION.txt' },
        { name: 'Staunty license text', path: 'pieces/staunty/LICENSE.txt' },
        ...licenseNames.map(name => ({ name, path: `notices/${name}.txt` })),
      ].map(({ name, path }) => <li key={name}><a href={`${import.meta.env.BASE_URL}${path}`} onClick={event => {
        event.preventDefault()
        void fetch(event.currentTarget.href).then(result => {
          if (!result.ok) throw Error('Missing license')
          return result.text()
        }).then(feedback).catch(() => feedback('License text unavailable.', 'warn'))
      }}>{name}</a></li>)}</ul>
      {message && <pre>{message}</pre>}
    </>}
    {storageIssue && <p className="feedback" role="alert">{storageIssue}</p>}
    </div>

    {!isBoard && <nav className="tabs" aria-label="Primary">
      {(Object.keys(tabs) as Tab[]).map(tab => <button key={tab} aria-current={tab === activeTab ? 'page' : undefined}
        onClick={() => selectTab(tab)}>{tabs[tab]}</button>)}
    </nav>}
  </main>
}

createRoot(document.getElementById('root')!).render(<GambitLab />)
