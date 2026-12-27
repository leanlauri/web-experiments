import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, castles, step } from '../src/game.js'

function run(game, frames, input = {}) {
  for (let i = 0; i < frames; i++) game.tick(input)
}

test('entire adventure from spawn using only player inputs', () => {
  const events = new Set(),
    game = new Game((name) => events.add(name))
  run(game, 60, { left: true })
  game.tick({ use: true })
  assert.equal(game.mode, 'craft')
  game.craft()
  assert.equal(game.gun, true)
  const travel = { right: true, up: true, attack: true }
  let wall = false,
    rope = false
  for (let i = 0; i < 150 && game.mode === 'play'; i++) {
    if (['chest', 'gate'].includes(game.prompt()?.action)) game.tick({ use: true })
    if (game.index === 0 && game.p.x > 20 && game.p.x < 21.6) game.tick({ ...travel, jump: true })
    run(game, 30, travel)
    if (game.p.grip?.side) wall = true
    if (game.p.grip?.side === 0) rope = true
  }
  assert.equal(game.mode, 'win')
  assert.equal(game.index, 2)
  assert.ok(wall && rope && game.gold >= 30)
  for (const event of ['shoot', 'defeat', 'chest', 'apples', 'jump', 'next', 'win'])
    assert.ok(events.has(event), event)
  const final = game.p.x
  run(game, 200, { left: true, use: true })
  assert.equal(game.p.x, final)
})

test('the slingshot forces a full restart after landing', () => {
  const game = new Game()
  run(game, 60, { left: true })
  game.tick({ use: true })
  game.craft()
  for (let n = 0; n < 1000 && game.mode === 'play'; n++) game.tick({ right: true, up: true, attack: true })
  assert.equal(game.mode, 'flight')
  assert.ok(game.gold > 0)
  run(game, 240, { jump: true, use: true })
  assert.equal(game.mode, 'splat')
  assert.ok(game.p.y < 0)
  game.restart()
  assert.equal(game.mode, 'play')
  assert.equal(game.gold, 0)
  assert.equal(game.gun, false)
  assert.equal(game.index, 0)
  assert.ok(game.items.every((i) => !i.taken))
})

test('treasure below walkways can be reached and only opened once', () => {
  const game = new Game()
  Object.assign(game.p, { x: 22, y: 2 })
  assert.equal(game.prompt().action, 'drop')
  run(game, 80, { down: true })
  assert.equal(game.p.y, 0)
  game.tick({ use: true })
  game.tick({ use: true })
  assert.equal(game.gold, 4)
  assert.equal(game.prompt(), undefined)
})

test('sword and stomp both earn gold, damage respects invincibility, apples expire', () => {
  const game = new Game()
  game.p.x = 9.6
  game.tick({ attack: true })
  assert.equal(game.gold, 1)
  assert.equal(game.enemies[0].dead, true)
  game.restart()
  Object.assign(game.p, { x: 10, y: 1.55, vy: -2, ground: false })
  run(game, 18)
  assert.ok(game.p.vy > 0)
  assert.equal(game.gold, 1)
  game.restart()
  game.p.x = 10
  run(game, 10)
  assert.equal(game.p.hp, 2)
  Object.assign(game.p, { x: 14.8, y: 1.9, vy: 0, vx: 0 })
  game.tick()
  assert.equal(game.p.hp, 3)
  assert.equal(game.p.power, 12)
  game.tick({ jump: true })
  assert.ok(game.p.vy > 13)
  run(game, 13 / step)
  assert.equal(game.p.power, 0)
})

test('all gates, including the throne, require enough gold', () => {
  const game = new Game()
  for (const [i, l] of castles.entries()) {
    game.load(i)
    Object.assign(game.p, { x: l.gate[0], y: l.gate[1] })
    game.gold = l.goal - 1
    game.tick({ use: true })
    assert.equal(game.index, i)
    assert.equal(game.mode, 'play')
    game.gold++
    game.tick({ use: true })
    assert.ok(game.index === i + 1 || game.mode === 'win')
  }
})
