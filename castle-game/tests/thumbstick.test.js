import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { direction } from '../src/thumbstick.js'

test('thumbstick filters center drift and separates running, climbing and diagonals', () => {
  assert.deepEqual(direction(0.08, -0.1), {})
  assert.deepEqual(direction(1, 0.27), { right: 1 })
  assert.deepEqual(direction(-0.25, 1), { down: 1 })
  assert.deepEqual(direction(-1, -1), { left: 1, up: 1 })
  assert.deepEqual(direction(3, 4), { right: 1, down: 1 })
})

test('partial stick tilt adjusts movement speed without changing facing or wall grip', () => {
  const game = new Game()
  const halfLeft = direction(-0.54, 0)
  for (let i = 0; i < 20; i++) game.tick(halfLeft)
  assert.ok(Math.abs(game.p.vx + 3) < 1e-6)
  assert.equal(game.p.dir, -1)
  game.p.x = 11.38
  game.tick(direction(0.38, -0.38))
  assert.equal(game.p.grip.side, 1)
  game.tick(direction(0.54, 0))
  assert.equal(game.p.grip.side, 1)
  game.tick(direction(-0.54, 0))
  assert.equal(game.p.grip, null)
})

test('running all the way left still reaches the workshop prompt', () => {
  const game = new Game()
  for (let i = 0; i < 120; i++) game.tick(direction(-1, 0))
  assert.equal(game.prompt()?.action, 'house')
})
