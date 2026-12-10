import assert from 'node:assert/strict'
import { test } from 'node:test'
import { lessonGame, lessons } from '../src/curriculum'
import { demonstrate, legalAnnotation, lessonStep, navigationBack, restoreDeviation, squareCenter } from '../src/training'

test('Back returns to the prior training view and resets a root tab to Home', () => {
  assert.deepEqual(navigationBack(['library', 'opening', 'demonstration', 'settings'], 'home'),
    ['library', 'opening', 'demonstration'])
  assert.deepEqual(navigationBack(['progress'], 'home'), ['home'])
})

test('Demonstration and drill use the same validated lesson positions', () => {
  const lesson = lessons[1]
  const opening = demonstrate(lesson, 0)
  assert.equal(opening.explanation, lesson.goal)
  assert.equal(demonstrate(lesson, 2).game.fen(), lessonGame(lesson, 2).fen())
  assert.match(demonstrate(lesson, 2).explanation, /Bxd8 is the scripted reply/)
  assert.equal(demonstrate(lesson, 5).game.isCheckmate(), true)
  assert.deepEqual(lessonStep(lesson, 2), { current: 2, total: 3 })
})

test('Hints and engine overlays accept only legal SAN and follow board orientation', () => {
  const game = lessonGame(lessons[0], 0)
  const hint = legalAnnotation(game, 'Bc5')
  assert.ok(hint)
  assert.deepEqual([hint.from, hint.to], ['f8', 'c5'])
  assert.deepEqual(squareCenter(hint.from, 'w'), [5.5, .5])
  assert.deepEqual(squareCenter(hint.from, 'b'), [2.5, 7.5])
  assert.equal(legalAnnotation(game, 'Bh8'), null)
})

test('Saved lesson deviations restore the exact legal position and alternatives', () => {
  const fen = lessonGame(lessons[0], 0).fen()
  assert.equal(restoreDeviation(fen, 'Be7', 'Bc5'), true)
  assert.equal(restoreDeviation(fen, 'Bc5', 'Bc5'), false)
  assert.equal(restoreDeviation(fen, 'Bh8', 'Bc5'), false)
  assert.equal(restoreDeviation('broken FEN', 'Be7', 'Bc5'), false)
})
