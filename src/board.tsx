import type { Chess, Square } from 'chess.js'
import type { Themes } from './themes'

export type Piece = 'p' | 'n' | 'b' | 'r' | 'q' | 'k'
export const pieceImage = (color: 'w' | 'b', piece: Piece, theme: Themes['pieces']) => {
  const file = theme === 'staunty' ? `staunty/${color}${piece.toUpperCase()}.svg` : `${color}-${piece}.svg`
  return `${import.meta.env.BASE_URL}pieces/${file}`
}
export const names = { k: 'king', q: 'queen', r: 'rook', b: 'bishop', n: 'knight', p: 'pawn' }
const files = [...'abcdefgh']
const ranks = [...'87654321']

export function Board({ game, side, selected, onTap, themes, last }: {
  game: Chess; side: 'w' | 'b'; selected: Square | null; onTap?: (square: Square) => void; themes: Themes; last?: readonly Square[];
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
        tabIndex={onTap ? undefined : -1} data-last={last?.includes(square) || undefined} onClick={onTap ? () => onTap(square) : undefined} className={`square ${(row + col) % 2 ? 'dark' : 'light'}`}>
        {col === 0 && <span className="rank" aria-hidden="true">{rank}</span>}
        {row === 7 && <span className="file" aria-hidden="true">{file}</span>}
        {piece && <img className="piece" src={pieceImage(piece.color, piece.type, themes.pieces)} alt="" draggable={false} />}
        {targets.has(square) && <span aria-hidden="true" className={piece ? 'capture' : 'target'} />}
      </button>
    }))}
  </div>
}
