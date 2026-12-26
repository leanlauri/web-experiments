import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, distance, privateFrame } from '../src/village.js'
import { boxes, projects, stories, trainAngle } from '../src/play.js'
import { interaction, openFloor } from '../src/house.js'
import { trails } from '../src/trails.js'

function setup() {
  const game = new Game()
  const p = game.addPlayer(),
    other = game.addPlayer()
  function tick(n = 9) {
    for (let i = 0; i < n; i++) game.tick()
  }
  function doAction(action, choice) {
    game.input(p.id, { dx: 0, dz: 0, action, choice })
    tick()
  }
  function playroom() {
    doAction('home')
    doAction('use')
    doAction('playroom')
    assert.ok(p.playroom)
  }
  function move(dx, dz, n) {
    game.input(p.id, { dx, dz })
    tick(n)
    game.input(p.id, { dx: 0, dz: 0 })
  }
  return { game, p, other, tick, doAction, playroom, move }
}

test('Each twin follows its player along every trail, into the cottage and back outside', () => {
  const { game, p, other, doAction, playroom, tick, move } = setup()
  assert.notEqual(p.twin, other.twin)
  assert.ok(!game.villagers.some((v) => v.name === 'Butko'))
  for (const [trail, { ux, uz }] of trails.entries()) {
    game.input(p.id, { dx: 0, dz: 0, action: 'trail', trail })
    assert.ok(distance(p, p.twin) < 2.1)
    move(ux, uz, 76)
    assert.ok(distance(p, p.twin) < 3)
    assert.equal(p.angle, p.twin.angle)
    assert.ok(distance(other, other.twin) < 2.1)
    doAction('village')
    assert.ok(distance(p, p.twin) < 2.1)
  }
  playroom()
  for (const [dx, dz] of [
    [1, 0],
    [0, -1],
    [-1, 0],
    [0, 1],
  ]) {
    move(dx, dz, 47)
    tick()
    assert.ok(distance(p, p.twin) < 3)
    assert.ok(openFloor(p.twin.x, p.twin.z, true))
  }
  doAction('playroom')
  assert.ok(openFloor(p.twin.x, p.twin.z, false))
  doAction('home')
  assert.ok(distance(p, p.twin) < 2.1)
  assert.equal(p.stink, 0)
})

test('Walk up to each toy and operate it together using the ordinary use button', () => {
  for (const [action, path] of [
    ['train', [[1, 0, 15]]],
    ['blocks', [[-1, 0, 20]]],
    [
      'tent',
      [
        [0, -1, 25],
        [-1, 0, 17],
      ],
    ],
    [
      'cupboard',
      [
        [0, -1, 36],
        [1, 0, 18],
      ],
    ],
  ]) {
    const { p, playroom, move, doAction } = setup()
    playroom()
    for (const args of path) move(...args)
    assert.equal(interaction(p).action, action)
    if (action === 'cupboard') continue
    doAction('use')
    assert.equal(p.activity, action)
    assert.ok(openFloor(p.x, p.z, true))
    doAction('use')
    if (action === 'tent') assert.equal(p.activity, '')
    if (action === 'blocks') assert.equal(p.toys.stack, 1)
    if (action === 'train') assert.equal(p.toys.speed, 2)
    move(0, 1, 1)
    assert.equal(p.activity, '')
  }
})

test('Train speed changes preserve its phase and a six-block tower tumbles and can be rebuilt', () => {
  const { p, game, playroom, doAction } = setup()
  doAction('train')
  assert.equal(p.toys, undefined)
  playroom()
  doAction('train')
  for (const speed of [2, 0, 1]) {
    const a = trainAngle(p.toys, game.time)
    doAction('use')
    assert.equal(p.toys.speed, speed)
    assert.ok(Math.abs(trainAngle(p.toys, game.time) - a - speed * 0.98 * 0.3) < 1e-6)
  }
  doAction('blocks')
  for (const n of [1, 2, 3, 4, 5, 6, 0, 1]) {
    doAction('use')
    assert.equal(p.toys.stack, n)
  }
  doAction('tidy')
  assert.equal(p.toys.stack, undefined)
})

test('Cupboard choices, books and finished artwork are private to the player', () => {
  const { p, game, other, playroom, doAction } = setup()
  playroom()
  for (const n of [-1, 0.5, '1', 9, 'constructor', undefined]) {
    for (const action of ['book', 'box', 'craft']) doAction(action, n)
    assert.equal(p.activity, '')
  }
  for (const i of stories.keys()) {
    doAction('book', i)
    assert.equal(p.toys.book, i)
    doAction('use')
    assert.equal(p.toys.page, 1)
    doAction('use')
    assert.equal(p.toys.book, undefined)
  }
  for (const i of boxes.keys()) {
    doAction('box', i)
    assert.equal(p.toys.box, i)
    doAction('use')
    assert.equal(p.activity, 'craft')
    assert.equal(p.idea, i)
  }
  for (const i of projects.keys()) {
    doAction('craft', i)
    for (const n of [1, 2]) {
      doAction('use')
      assert.equal(p.toys.step, n)
    }
    doAction('use')
    assert.equal(p.activity, '')
    assert.ok(p.toys.gallery & (1 << i))
  }
  const frame = privateFrame(game.frame(), other.id)
  assert.equal(frame.players[0].toys, undefined)
  assert.equal(frame.players[0].twin, undefined)
  assert.ok(!frame.events.some((e) => e.inside))
  doAction('home')
  assert.equal(p.idea, undefined)
  assert.equal(p.toys, undefined)
  assert.equal(p.until.book, undefined)
  doAction('use')
  assert.equal(p.toys.gallery, 7)
})

test('Shared ideas rotate between projects and can start a craft straight from the forest', () => {
  const { p, game, doAction, tick } = setup()
  for (const i of projects.keys()) {
    doAction('think')
    assert.equal(p.idea, i)
    assert.ok(p.thinking > game.time)
    tick(10)
  }
  doAction('craft', p.idea)
  assert.ok(p.inside && p.playroom)
  assert.equal(p.activity, 'craft')
  assert.ok(distance(p, p.twin) < 3)
})
