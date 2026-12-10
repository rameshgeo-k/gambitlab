import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Chess } from 'chess.js'
import { lessonGame, lessons, opening } from '../src/curriculum'
import { analyze } from '../src/engine'

test('Stafford position replays with Black a pawn down and White to move', () => {
  const game = new Chess()
  for (const move of opening.moves) assert.equal(game.move(move, { strict: true }).san, move)
  assert.equal(game.turn(), 'w')
  assert.equal(game.board().flat().filter(piece => piece?.type === 'p' && piece.color === 'b').length, 7)
  assert.equal(game.board().flat().filter(piece => piece?.type === 'p' && piece.color === 'w').length, 8)
})

test('every scripted SAN is canonical and starts on the learner’s turn', () => {
  for (const lesson of lessons) {
    const game = lessonGame(lesson, 0)
    assert.equal(game.turn(), lesson.side)
    for (const move of lesson.line) assert.equal(game.move(move, { strict: true }).san, move)
    if (lesson.id === 'trap') assert.equal(game.isCheckmate(), true)
  }
})

test('bounded engine finds the Stafford mate and handles terminal positions', () => {
  const lesson = lessons[1]
  const before = lessonGame(lesson, 4)
  assert.equal(analyze(before.fen(), 2).best, 'Bg4#')
  assert.deepEqual(analyze(lessonGame(lesson, 5).fen()), { best: null, score: -100000 })
  const defaultPosition = lessonGame(lessons[0], 0)
  assert.ok(defaultPosition.moves().includes(analyze(defaultPosition.fen()).best ?? ''))
})
