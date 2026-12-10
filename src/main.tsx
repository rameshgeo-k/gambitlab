import { App as NativeApp } from '@capacitor/app'
import { Capacitor, type PluginListenerHandle } from '@capacitor/core'
import { Chess, type Square } from 'chess.js'
import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { lessonGame, lessons, opening, type Lesson } from './curriculum'
import { readProgress, saveProgress } from './progress'
import { boardThemes, defaultThemes, pieceThemes, readThemes, saveThemes, type Themes } from './themes'
import './style.css'

type Piece = 'p' | 'n' | 'b' | 'r' | 'q' | 'k'
const pieceImage = (color: 'w' | 'b', piece: Piece, theme: Themes['pieces']) => {
  const file = theme === 'staunty' ? `staunty/${color}${piece.toUpperCase()}.svg` : `${color}-${piece}.svg`
  return `${import.meta.env.BASE_URL}pieces/${file}`
}
const names = { k: 'king', q: 'queen', r: 'rook', b: 'bishop', n: 'knight', p: 'pawn' }
const files = [...'abcdefgh']
const ranks = [...'87654321']

function Board({ game, side, selected, onTap, themes }: {
  game: Chess; side: 'w' | 'b'; selected: Square | null; onTap: (square: Square) => void; themes: Themes;
}) {
  const targets = new Set(selected ? game.moves({ square: selected, verbose: true }).map(move => move.to) : [])
  const shownFiles = side === 'w' ? files : [...files].reverse()
  const shownRanks = side === 'w' ? ranks : [...ranks].reverse()
  return <div className="board" data-board-theme={themes.board} data-piece-theme={themes.pieces} role="group" aria-label="Chessboard">
    {shownRanks.flatMap((rank, row) => shownFiles.map((file, col) => {
      const square = (file + rank) as Square
      const piece = game.get(square)
      const label = piece ? `${square}, ${piece.color === 'w' ? 'White' : 'Black'} ${names[piece.type]}` : square
      return <button key={square} type="button" aria-label={label} aria-pressed={selected === square}
        onClick={() => onTap(square)} className={`square ${(row + col) % 2 ? 'dark' : 'light'}`}>
        {col === 0 && <span className="rank" aria-hidden="true">{rank}</span>}
        {row === 7 && <span className="file" aria-hidden="true">{file}</span>}
        {piece && <img className="piece" src={pieceImage(piece.color, piece.type, themes.pieces)} alt="" draggable={false} />}
        {targets.has(square) && <span aria-hidden="true" className={piece ? 'capture' : 'target'} />}
      </button>
    }))}
  </div>
}

type Page = 'catalogue' | 'opening' | 'lesson' | 'explore' | 'themes' | 'credits'

function GambitLab() {
  const [page, setPage] = useState<Page>('catalogue')
  const [lesson, setLesson] = useState<Lesson>(lessons[0])
  const [plies, setPlies] = useState(0)
  const [played, setPlayed] = useState<string[]>([])
  const [selected, setSelected] = useState<Square | null>(null)
  const [promotion, setPromotion] = useState<{ from: Square; to: Square } | null>(null)
  const [message, setMessage] = useState('')
  const [completed, setCompleted] = useState<string[]>([])
  const [ready, setReady] = useState(false)
  const [storageIssue, setStorageIssue] = useState('')
  const [thinking, setThinking] = useState(false)
  const [themes, setThemes] = useState(defaultThemes)
  const [themesReady, setThemesReady] = useState(false)
  const [themeIssue, setThemeIssue] = useState('')
  const themeWrites = useRef(Promise.resolve())
  const workerRef = useRef<Worker | null>(null)
  const timeoutRef = useRef<number | undefined>(undefined)
  const game = page === 'lesson' ? lessonGame(lesson, plies) : new Chess()
  if (page === 'explore') for (const move of [...opening.moves, ...played]) game.move(move)
  const isDone = plies === lesson.line.length

  function stopAnalysis() {
    workerRef.current?.terminate()
    workerRef.current = null
    window.clearTimeout(timeoutRef.current)
    setThinking(false)
  }

  function resetBoard() {
    stopAnalysis()
    setSelected(null)
    setPromotion(null)
    setMessage('')
  }

  function navigate(next: Page) {
    resetBoard()
    setPage(next)
    window.scrollTo(0, 0)
  }

  function back() {
    if (promotion) setPromotion(null)
    else if (page === 'lesson' || page === 'explore') navigate('opening')
    else if (page !== 'catalogue') navigate('catalogue')
    else void NativeApp.minimizeApp()
  }

  const backRef = useRef(back)
  backRef.current = back

  useEffect(() => {
    let alive = true
    void readThemes().then(saved => {
      if (alive) setThemes(saved)
    }).catch(() => {
      if (alive) setThemeIssue('Saved themes could not be read.')
    }).finally(() => {
      if (alive) setThemesReady(true)
    })
    return () => { alive = false }
  }, [])

  useEffect(() => {
    for (const color of ['w', 'b'] as const) {
      for (const piece of Object.keys(names) as Piece[]) {
        const image = new Image()
        image.src = pieceImage(color, piece, themes.pieces)
      }
    }
  }, [themes.pieces])

  function updateThemes(next: Themes) {
    setThemes(next)
    themeWrites.current = themeWrites.current.then(() => saveThemes(next)).then(
      () => setThemeIssue(''),
      () => setThemeIssue('Theme changes could not be saved.'),
    )
  }

  useEffect(() => {
    let alive = true
    void readProgress().then(value => {
      if (alive) {
        setCompleted(value)
        setReady(true)
      }
    }).catch(() => { if (alive) setStorageIssue('Saved progress could not be read. Restart GambitLab to try again.') })
    return () => { alive = false }
  }, [])

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    let disposed = false
    const handles: PluginListenerHandle[] = []
    function keep(handle: PluginListenerHandle) {
      if (disposed) void handle.remove()
      else handles.push(handle)
    }
    void NativeApp.addListener('backButton', () => backRef.current()).then(keep)
    void NativeApp.addListener('appStateChange', ({ isActive }) => {
      if (!isActive) stopAnalysis()
    }).then(keep)
    return () => {
      disposed = true
      for (const handle of handles) void handle.remove()
      workerRef.current?.terminate()
      window.clearTimeout(timeoutRef.current)
    }
  }, [])

  const writes = useRef(Promise.resolve())
  function persist(next: string[]) {
    writes.current = writes.current.then(() => saveProgress(next)).then(
      () => setStorageIssue(''),
      () => setStorageIssue('Progress could not be saved on this device.'),
    )
  }

  function start(item: Lesson) {
    setLesson(item)
    setPlies(0)
    navigate('lesson')
  }

  function commit(from: Square, to: Square, piece?: Piece) {
    const move = game.move({ from, to, promotion: piece })
    resetBoard()
    if (page === 'explore') {
      setPlayed([...played, move.san])
      return
    }
    if (move.san !== lesson.line[plies]) {
      setMessage('That move is legal. Try the move that fits this lesson’s goal.')
      return
    }
    const next = Math.min(plies + 2, lesson.line.length)
    setPlies(next)
    if (next === lesson.line.length) {
      if (!completed.includes(lesson.id)) {
        const updated = [...completed, lesson.id]
        setCompleted(updated)
        persist(updated)
      }
    } else {
      setMessage(`Correct. The reply is ${lesson.line[plies + 1]}.`)
    }
  }

  function tap(square: Square) {
    if (promotion || (page === 'lesson' && isDone) || game.isGameOver()) return
    const piece = game.get(square)
    if (square === selected) {
      setSelected(null)
    } else if (piece?.color === game.turn()) {
      setSelected(square)
    } else if (selected) {
      const moves = game.moves({ square: selected, verbose: true }).filter(move => move.to === square)
      if (moves.some(move => move.promotion)) setPromotion({ from: selected, to: square })
      else if (moves.length) commit(selected, square)
      else setMessage('That square is unavailable for the selected piece.')
    }
  }

  function runAnalysis() {
    stopAnalysis()
    setMessage('')
    setThinking(true)
    try {
      const worker = new Worker(new URL('./engine.worker.ts', import.meta.url), { type: 'module' })
      workerRef.current = worker
      worker.onmessage = ({ data }) => {
        stopAnalysis()
        setMessage(data.error ? 'Analysis unavailable.' : data.best
          ? `Engine suggestion for ${game.turn() === 'w' ? 'White' : 'Black'}: ${data.best}`
          : 'The game is over.')
      }
      worker.onerror = () => { stopAnalysis(); setMessage('Analysis unavailable.') }
      timeoutRef.current = window.setTimeout(() => { stopAnalysis(); setMessage('Analysis timed out.') }, 5000)
      worker.postMessage(game.fen())
    } catch {
      stopAnalysis()
      setMessage('Analysis unavailable.')
    }
  }

  const count = lessons.filter(item => completed.includes(item.id)).length
  return <main>
    <header className="app-header">
      {page === 'catalogue' ? <img className="mark" src={pieceImage('w', 'n', 'custom')} alt="" /> : <button className="back" aria-label="Go back" onClick={back}>‹</button>}
      <div className="brand">GambitLab</div>
      {page === 'catalogue' && <button className="credits" onClick={() => navigate('credits')}>Licenses</button>}
    </header>

    {page === 'catalogue' && <>
      <h1>Opening catalogue</h1>
      <button className="opening-card" onClick={() => navigate('opening')}>
        <span className="eyebrow">{opening.eco}</span>
        <strong>{opening.name}</strong>
        <span>{count} of {lessons.length} lessons complete <span aria-hidden="true"> →</span></span>
      </button>
      <button className="secondary full" onClick={() => navigate('themes')}>Themes</button>
    </>}

    {page === 'themes' && <>
      <h1>Themes</h1>
      <fieldset className="theme-options" disabled={!themesReady}>
        <legend>Board</legend>
        {(Object.keys(boardThemes) as Themes['board'][]).map(board => <label key={board}>
          <input type="radio" name="board-theme" checked={themes.board === board}
            onChange={() => updateThemes({ ...themes, board })} />
          {boardThemes[board]}
        </label>)}
      </fieldset>
      <fieldset className="theme-options" disabled={!themesReady}>
        <legend>Pieces</legend>
        {(Object.keys(pieceThemes) as Themes['pieces'][]).map(pieces => <label key={pieces}>
          <input type="radio" name="piece-theme" checked={themes.pieces === pieces}
            onChange={() => updateThemes({ ...themes, pieces })} />
          {pieceThemes[pieces]}
        </label>)}
      </fieldset>
      {themeIssue && <p className="feedback" role="alert">{themeIssue}</p>}
    </>}

    {page === 'opening' && <>
      <div className="eyebrow">{opening.eco}</div>
      <h1>{opening.name}</h1>
      <p>{opening.intro}</p>
      <p className="notation">1. e4 e5 2. Nf3 Nf6 3. Nxe5 Nc6 4. Nxc6 dxc6</p>
      <div className="lesson-list">{lessons.map(item => <button className="lesson-row" key={item.id} disabled={!ready} onClick={() => start(item)}>
        <span><strong>{item.title}</strong><small>Play as {item.side === 'w' ? 'White' : 'Black'}</small></span>
        {completed.includes(item.id) ? <span aria-label="Complete">✓</span> : <span aria-hidden="true">›</span>}
      </button>)}</div>
      <button className="secondary full" onClick={() => { setPlayed([]); navigate('explore') }}>Explore the position</button>
    </>}

    {(page === 'lesson' || page === 'explore') && <>
      <div className="eyebrow">{opening.name}</div>
      <h1>{page === 'lesson' ? lesson.title : 'Explore'}</h1>
      <p>{page === 'lesson' ? lesson.goal : 'Play both sides from the Stafford Gambit and ask the local engine for a suggestion.'}</p>
      <Board game={game} side={page === 'lesson' ? lesson.side : 'w'} selected={selected} onTap={tap} themes={themes} />
      <p className="position" aria-live="polite">{game.isCheckmate() ? 'Checkmate' : game.isDraw() ? 'Draw' : `${game.turn() === 'w' ? 'White' : 'Black'} to move${game.isCheck() ? ' · Check' : ''}`}</p>
      {promotion && <div className="actions" role="group" aria-label="Choose promotion piece">
        {(['q', 'r', 'b', 'n'] as const).map(piece => <button key={piece} className="secondary" onClick={() => commit(promotion.from, promotion.to, piece)}>{names[piece]}</button>)}
      </div>}
      {page === 'lesson' && (isDone ? <div className="result">
        <strong>Lesson complete</strong><p>{lesson.takeaway}</p>
        <button className="primary" onClick={() => navigate('opening')}>Back to lessons</button>
      </div> : <div className="actions">
        <button className="secondary" onClick={() => setMessage(lesson.hints[plies / 2])}>Hint</button>
        <button className="secondary" onClick={() => start(lesson)}>Restart</button>
      </div>)}
      {page === 'explore' && <div className="actions">
        <button className="primary" disabled={thinking || game.isGameOver()} onClick={runAnalysis}>{thinking ? 'Analyzing…' : 'Suggest move'}</button>
        <button className="secondary" disabled={!played.length} onClick={() => { resetBoard(); setPlayed(played.slice(0, -1)) }}>Undo</button>
        <button className="secondary" disabled={!played.length} onClick={() => { resetBoard(); setPlayed([]) }}>Reset</button>
      </div>}
      <p className="feedback" role="status">{message}</p>
    </>}

    {page === 'credits' && <>
      <h1>Licenses and attribution</h1>
      <p>Staunty by sadsnake1 · CC BY-NC-SA 4.0</p>
      <ul className="license-list">{[
        { name: 'Staunty attribution', path: 'pieces/staunty/ATTRIBUTION.txt' },
        { name: 'Staunty license text', path: 'pieces/staunty/LICENSE.txt' },
        ...['chess.js', 'react', 'react-dom', 'scheduler', 'capacitor-core', 'capacitor-android', 'capacitor-app', 'capacitor-preferences']
          .map(name => ({ name, path: `notices/${name}.txt` })),
      ].map(({ name, path }) =>
        <li key={name}><a href={`${import.meta.env.BASE_URL}${path}`} onClick={event => {
          event.preventDefault()
          const url = event.currentTarget.href
          void fetch(url).then(response => {
            if (!response.ok) throw new Error('Missing license')
            return response.text()
          }).then(setMessage).catch(() => setMessage('License text unavailable.'))
        }}>{name}</a></li>)}</ul>
      {message && <pre>{message}</pre>}
    </>}
    {storageIssue && <p className="feedback" role="alert">{storageIssue}</p>}
  </main>
}

createRoot(document.getElementById('root')!).render(<GambitLab />)
