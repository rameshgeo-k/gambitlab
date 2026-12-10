import { Chess, type Move } from 'chess.js'

const values = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 }
const mate = 100_000
const order = (move: Move) => (move.captured ? 10 * values[move.captured] - values[move.piece] : 0)
  + (move.promotion ? values[move.promotion] : 0)
const orderedMoves = (game: Chess) => game.moves({ verbose: true }).sort((a, b) => order(b) - order(a))

function material(game: Chess) {
  return game.board().flat().reduce((total, piece) => (
    piece ? total + values[piece.type] * (piece.color === game.turn() ? 1 : -1) : total
  ), 0)
}

export function analyze(fen: string, depth = 2) {
  const game = new Chess(fen)
  const search = (remaining: number, alpha: number, beta: number, ply: number): number => {
    const moves = orderedMoves(game)
    if (!moves.length) return game.isCheck() ? -mate + ply : 0
    if (game.isDrawByFiftyMoves() || game.isInsufficientMaterial() || game.isThreefoldRepetition()) return 0
    if (remaining === 0) return material(game)
    for (const move of moves) {
      game.move(move)
      const score = -search(remaining - 1, -beta, -alpha, ply + 1)
      game.undo()
      if (score >= beta) return score
      alpha = Math.max(alpha, score)
    }
    return alpha
  }

  let best: string | null = null
  let score = -Infinity
  if (game.isGameOver()) return { best, score: game.isCheckmate() ? -mate : 0 }
  for (const move of orderedMoves(game)) {
    game.move(move)
    const result = -search(depth - 1, -Infinity, -score, 1)
    game.undo()
    if (result > score) {
      best = move.san
      score = result
    }
  }
  return { best, score }
}
