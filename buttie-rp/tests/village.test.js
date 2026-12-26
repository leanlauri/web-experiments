import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, distance, houses, limit, readInput, smelly } from '../src/village.js'

function tick(game, count) {
  for (let i = 0; i < count; i++) game.tick()
}

test('Players run, gain stink, scare a friend and win them back', () => {
  const game = new Game()
  const p = game.addPlayer()
  game.input(p.id, { dx: 0, dz: -1 })
  tick(game, 60)
  game.input(p.id, { dx: 0, dz: 1 })
  tick(game, 50)
  assert.ok(p.stink >= smelly)
  assert.ok(game.villagers.some((v) => v.scared))
  game.input(p.id, { dx: 0, dz: 0, action: 'fart' })
  game.tick()
  assert.ok(p.stink < smelly)
  assert.ok(game.villagers.every((v) => !v.scared))
  assert.ok(game.villagers.some((v) => v.happy > 0))
  assert.deepEqual(
    game.frame().events.map((e) => e.action),
    ['fart'],
  )
  assert.deepEqual(game.frame().events, [])
})

test('Poop clears all stink and one player cannot calm a friend beside a second smelly player', () => {
  const game = new Game(),
    a = game.addPlayer(),
    b = game.addPlayer()
  a.stink = b.stink = 100
  game.tick()
  game.input(a.id, { dx: 0, dz: 0, action: 'poop' })
  game.tick()
  assert.equal(a.stink, 0)
  assert.ok(game.villagers.some((v) => v.scared))
  game.input(b.id, { dx: 0, dz: 0, action: 'poop' })
  game.tick()
  assert.ok(game.villagers.every((v) => !v.scared))
})

test('Movement and actions have server-side limits', () => {
  assert.equal(readInput({ dx: Infinity, dz: 0 }), undefined)
  assert.equal(readInput({ dx: 0, dz: 0, action: 'constructor' }).action, '')
  const game = new Game(),
    p = game.addPlayer()
  for (const action of ['jump', 'hat', 'hat']) game.input(p.id, { dx: 300, dz: 400, action })
  game.tick()
  assert.ok(p.y > 0)
  assert.ok(p.speed <= 5.001)
  assert.equal(p.hat, true)
  tick(game, 360)
  assert.equal(p.y, 0)
  assert.ok(Math.hypot(p.x, p.z) <= 17.001)
  assert.ok(game.frame().events.length === 2)
  game.input(p.id, { dx: 0, dz: 0, action: 'hat' })
  assert.equal(p.hat, false)
})

test('A player cannot pass through a cottage', () => {
  const game = new Game(),
    p = game.addPlayer()
  const [x, z, r] = houses[1]
  game.input(p.id, { dx: x, dz: z - p.z })
  tick(game, 125)
  assert.ok(distance(p, { x, z }) >= r + 0.71)
  assert.ok(p.z > z)
})

test('Room slots stay distinct when players leave and join', () => {
  const game = new Game()
  for (let i = 0; i < limit; i++) game.addPlayer()
  assert.equal(game.addPlayer(), undefined)
  game.players.delete(2)
  assert.equal(game.addPlayer().id, 2)
  assert.equal(game.players.size, limit)
})
