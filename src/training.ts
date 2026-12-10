import { Chess, type Square } from 'chess.js'
import { lessonGame, type Lesson } from './curriculum'

export function legalAnnotation(game: Chess, san: unknown) {
  if (typeof san !== 'string') return null
  return game.moves({ verbose: true }).find(move => move.san === san) ?? null
}

export function restoreDeviation(fen: string, played: string, expected: string) {
  try {
    const game = new Chess(fen)
    return played !== expected && !!legalAnnotation(game, played) && !!legalAnnotation(game, expected)
  } catch {
    return false
  }
}

export function lessonStep(lesson: Lesson, plies: number) {
  return { current: Math.floor(plies / 2) + 1, total: Math.ceil(lesson.line.length / 2) }
}

export function demonstrate(lesson: Lesson, step: number) {
  const game = lessonGame(lesson, step)
  const history = game.history({ verbose: true })
  const last = history[history.length - 1]
  const explanation = step === 0 ? lesson.goal
    : step === lesson.line.length ? lesson.takeaway
    : step % 2 === 1 ? lesson.hints[Math.floor(step / 2)]
    : `${last.san} is the scripted reply. ${lesson.hints[step / 2]}`
  return { game, explanation }
}

export function squareCenter(square: Square, side: 'w' | 'b') {
  const file = square.charCodeAt(0) - 97
  const rank = Number(square[1]) - 1
  return side === 'w' ? [file + .5, 7.5 - rank] : [7.5 - file, rank + .5]
}

export function navigationBack<T>(stack: T[], home: T) {
  return stack.length > 1 ? stack.slice(0, -1) : [home]
}
