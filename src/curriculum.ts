import { Chess } from 'chess.js'

export const opening = {
  id: 'stafford',
  name: 'Stafford Gambit',
  eco: 'C42 · Petrov Defense',
  intro: 'Black gives up a pawn for rapid development and pressure on f2. Learn the attacking pattern, then see how White can stay out of trouble.',
  moves: ['e4', 'e5', 'Nf3', 'Nf6', 'Nxe5', 'Nc6', 'Nxc6', 'dxc6'],
}

export const lessons = [
  {
    id: 'bishop', title: 'Aim at f2', side: 'b', setup: ['d3'], line: ['Bc5'],
    goal: 'Develop a piece with an immediate threat against White’s position.',
    hints: ['Put the bishop on the diagonal that points to f2.'],
    takeaway: 'The bishop on c5 targets f2 and helps Black build pressure before White finishes developing.',
  },
  {
    id: 'trap', title: 'Spot the queen bait', side: 'b', setup: ['d3', 'Bc5', 'Bg5'],
    line: ['Nxe4', 'Bxd8', 'Bxf2+', 'Ke2', 'Bg4#'],
    goal: 'White’s bishop attacks your queen. Find Black’s forcing sequence.',
    hints: ['Capture the pawn on e4 with your knight.', 'Give check on f2 with your bishop.', 'Use your other bishop to deliver mate from g4.'],
    takeaway: 'The queen sacrifice works in this exact position because the bishops and knight cover the king’s escape squares.',
  },
  {
    id: 'defense', title: 'Defend as White', side: 'w', setup: [],
    line: ['Nc3', 'Bc5', 'Be2'],
    goal: 'Develop the queenside knight, then prepare to castle.',
    hints: ['Develop your queenside knight to c3.', 'Develop your king’s bishop to e2 so you can castle next.'],
    takeaway: 'Nc3 and Be2 keep White on a development plan against this reply. Black can choose other moves, and the right defense depends on the position.',
  },
] as const

export type Lesson = typeof lessons[number]

export function lessonGame(lesson: Lesson, solvedPlies: number) {
  const game = new Chess()
  for (const move of [...opening.moves, ...lesson.setup, ...lesson.line.slice(0, solvedPlies)]) game.move(move)
  return game
}
