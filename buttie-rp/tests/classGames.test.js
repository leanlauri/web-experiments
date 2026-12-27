import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, privateFrame, step } from '../src/village.js'
import { classmates, danceBeat, starSpots } from '../src/classGames.js'
import { graduated, readWork, reportCard, schoolKey } from '../src/schoolwork.js'
import { schoolLines } from '../src/schoolStory.js'

function input(game, p, action, kind, dx = 0, dz = 0) {
  game.input(p.id, { action, kind, dx, dz })
}
function join(game, mode) {
  const p = game.addPlayer()
  input(game, p, 'goSchool')
  input(game, p, 'classRun', mode)
  return p
}
function advance(game, seconds) {
  for (let i = 0; i < Math.round(seconds / step); i++) game.tick()
}

test('The whole owner question is one caption and one speech request', () => {
  assert.deepEqual(
    schoolLines.map((line) => line.text),
    ["Where's my owner and when are they going to come?", "We're alive. We're free to do what we want."],
  )
})

test('A plush chases the tagger, respects the head start and can catch a stationary child', () => {
  const game = new Game(),
    p = join(game, 'tag')
  game.tick()
  const room = game.games.tag
  assert.equal(room.it, p.id)
  assert.equal(room.bots.length, classmates.length)
  for (let tag = 1; tag <= 3; tag++) {
    // Start next to Zip, then run away and wait to get tagged back.
    Object.assign(p.classroom, { x: room.bots[0].x, z: room.bots[0].z })
    input(game, p, undefined, undefined, 1, 0)
    game.tick()
    assert.equal(room.it, -1)
    assert.equal(p.classroom.score, tag)
    assert.equal(!!p.classroom.won, tag === 3)
    input(game, p, undefined, undefined, -1, 0)
    advance(game, 0.65)
    input(game, p)
    advance(game, 0.6)
    assert.equal(room.it, -1)
    advance(game, 1.35)
    assert.equal(room.it, p.id)
    assert.equal(room.from, -1)
    advance(game, 1.4)
  }
  assert.equal(p.attended, 0)
})

test('Two online players pass the red star both ways. A departing tagger never stalls play', () => {
  const game = new Game(),
    a = join(game, 'tag'),
    b = join(game, 'tag')
  Object.assign(b.classroom, { x: a.classroom.x + 1.23, z: a.classroom.z })
  input(game, a, undefined, undefined, 1)
  game.tick()
  assert.equal(game.games.tag.it, b.id)
  assert.equal(privateFrame(game.frame(), a.id).games.tag.it, b.id)
  input(game, a)
  advance(game, 1.5)
  input(game, b, undefined, undefined, -1)
  game.tick()
  assert.equal(game.games.tag.it, a.id)
  assert.equal(b.classroom.score, 1)
  input(game, b)
  input(game, a, 'yard')
  advance(game, 4)
  assert.equal(game.games.tag.it, b.id)
  assert.ok(game.games.tag.from < 0)
  input(game, b, 'yard')
  game.tick()
  assert.equal(game.games.tag, undefined)
})

test('All players share the hunt. Each star scores once and helpers cannot earn your A+ for you', () => {
  const game = new Game(),
    a = join(game, 'hunt'),
    b = join(game, 'hunt')
  for (let i = 0; i < 3; i++) {
    for (const p of [a, b]) {
      Object.assign(p.classroom, starSpots[i])
      input(game, p, undefined, undefined, 1)
    }
    game.tick()
    assert.equal(a.classroom.score, i + 1)
    assert.equal(b.classroom.score, 0)
  }
  assert.ok(!a.classroom.won)
  input(game, a)
  input(game, b)
  advance(game, 12)
  assert.ok(game.games.hunt.total >= 12)
  assert.ok(a.classroom.won)
  assert.ok(!b.classroom.won)
  assert.equal(b.attended, undefined)
  assert.ok(game.games.hunt.ready.some((t) => t < game.time))
  assert.equal(privateFrame(game.frame(), b.id).games.hunt.total, game.games.hunt.total)
})

test('Freeze dance shares its beat and awards three stops only to a child who danced then froze', () => {
  const game = new Game(),
    dancer = join(game, 'dance'),
    late = join(game, 'dance'),
    idle = join(game, 'dance')
  game.tick()
  const room = game.games.dance
  for (let i = 0; i < 3; i++) {
    for (const p of [dancer, late]) input(game, p, undefined, undefined, i % 2 ? -1 : 1)
    advance(game, 4.2)
    assert.ok(danceBeat(room, game.time).freeze)
    const still = structuredClone(room.bots)
    input(game, dancer)
    advance(game, 2)
    assert.deepEqual(still, room.bots)
    assert.equal(dancer.classroom.score, i + 1)
    assert.equal(idle.classroom.score, 0)
    assert.equal(late.classroom.score, 0)
    advance(game, 0.3)
  }
  assert.ok(dancer.classroom.won)
  assert.equal(dancer.attended, 0)
  assert.equal(idle.attended, undefined)
})

test('Different games share no targets, and invalid activity requests stay in the schoolyard', () => {
  const game = new Game(),
    a = join(game, 'hunt'),
    b = join(game, 'tag'),
    c = join(game, 'dance')
  const other = join(game, 'unknown')
  game.tick()
  assert.equal(other.classroom, undefined)
  for (const p of [a, b, c]) {
    const frame = privateFrame(game.frame(), p.id)
    assert.deepEqual(Object.keys(frame.games), [p.classroom.mode])
    assert.equal(frame.players.filter((pl) => pl.classroom).length, 1)
  }
  assert.equal(privateFrame(game.frame(), null).games, undefined)
})

test('Three A+ grades in any combination qualify and old certificates survive', () => {
  const grades = new Map()
  const storage = { getItem: (key) => grades.get(key) }
  const scores = readWork('[3,3,3]')
  assert.deepEqual(reportCard(scores, storage), ['Maths', 'Reading', 'Nature'])
  assert.ok(graduated(scores, storage))
  scores[1] = scores[2] = 0
  grades.set(schoolKey + '-art', 'A+')
  grades.set(schoolKey + '-tunes', '3')
  assert.ok(!graduated(scores, storage))
  grades.set(schoolKey + '-dance', 'A+')
  assert.ok(graduated(scores, storage))
  assert.deepEqual(reportCard(scores, storage), ['Maths', 'Art', 'Freeze dance'])
})
