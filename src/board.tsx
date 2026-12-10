import type { Chess, Square } from 'chess.js'
import { squareCenter } from './training'
import type { Themes } from './themes'

export type Piece = 'p' | 'n' | 'b' | 'r' | 'q' | 'k'
export const pieceImage = (color: 'w' | 'b', piece: Piece, theme: Themes['pieces']) => {
  const file = theme === 'staunty' ? `staunty/${color}${piece.toUpperCase()}.svg` : `${color}-${piece}.svg`
  return `${import.meta.env.BASE_URL}pieces/${file}`
}
export const names = { k: 'king', q: 'queen', r: 'rook', b: 'bishop', n: 'knight', p: 'pawn' }
const files = [...'abcdefgh']
const ranks = [...'87654321']

type Annotation = { from: Square; to: Square; label: string }

export function Board({ game, side, selected, onTap, themes, last, arrow }: {
  game: Chess; side: 'w' | 'b'; selected: Square | null; onTap?: (square: Square) => void; themes: Themes; last?: readonly Square[];
  arrow?: Annotation | null;
}) {
  const targets = new Set(selected ? game.moves({ square: selected, verbose: true }).map(move => move.to) : [])
  const shownFiles = side === 'w' ? files : [...files].reverse()
  const shownRanks = side === 'w' ? ranks : [...ranks].reverse()
  const SquareControl = onTap ? 'button' : 'span'
  return <div className="board" data-board-theme={themes.board} data-piece-theme={themes.pieces} role="group" aria-label="Chessboard">
    {shownRanks.flatMap((rank, row) => shownFiles.map((file, col) => {
      const square = (file + rank) as Square
      const piece = game.get(square)
      const label = piece ? `${square}, ${piece.color === 'w' ? 'White' : 'Black'} ${names[piece.type]}` : square
      return <SquareControl key={square} type={onTap ? 'button' : undefined} role={onTap ? undefined : 'img'}
        aria-label={label} aria-pressed={onTap ? selected === square : undefined}
        data-last={last?.includes(square) || undefined} data-arrow={arrow?.from === square || arrow?.to === square || undefined}
        onClick={onTap ? () => onTap(square) : undefined} className={`square ${(row + col) % 2 ? 'dark' : 'light'}`}>
        {col === 0 && <span className="rank" aria-hidden="true">{rank}</span>}
        {row === 7 && <span className="file" aria-hidden="true">{file}</span>}
        {piece && <img className="piece" src={pieceImage(piece.color, piece.type, themes.pieces)} alt="" draggable={false} />}
        {targets.has(square) && <span aria-hidden="true" className={piece ? 'capture' : 'target'} />}
      </SquareControl>
    }))}
    {arrow && <BoardArrow from={arrow.from} to={arrow.to} side={side} label={arrow.label} />}
  </div>
}

function BoardArrow({ from, to, side, label }: Annotation & { side: 'w' | 'b' }) {
  const [x1, y1] = squareCenter(from, side)
  const [x2, y2] = squareCenter(to, side)
  const angle = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI
  const length = Math.hypot(x2 - x1, y2 - y1)
  return <svg className="board-arrow" viewBox="0 0 8 8" role="img" aria-label={label}>
    <path transform={`translate(${x1} ${y1}) rotate(${angle})`}
      d={`M.18 -.09 H${length - .41} V-.23 L${length - .09} 0 L${length - .41} .23 V.09 H.18 Z`} />
  </svg>
}
