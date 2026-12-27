import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, privateFrame, step } from '../src/village.js'
import { atSchool, trails } from '../src/trails.js'
import { schoolDate, dayLength, cycle } from '../src/daylight.js'
import { schoolStatus } from '../src/attendance.js'
import { runner } from '../src/classGames.js'

function act(game, p, action, kind) {
  game.input(p.id, { dx: 0, dz: 0, action, kind })
}
function advance(game, seconds) {
  for (let i = 0; i < Math.round(seconds / step); i++) game.tick()
}

test('Skipping after breakfast launches just that pair immediately and never twice in one school day', () => {
  const game = new Game()
  const p = game.addPlayer(),
    friend = game.addPlayer()
  act(game, p, 'skipSchool')
  assert.ok(!p.sling)
  game.input(p.id, { dx: 0, dz: 0, action: 'breakfast', food: 'pancakes' })
  assert.ok(p.inside && !p.playroom)
  assert.equal(p.activity, 'pancakes')
  advance(game, 1)
  act(game, p, 'skipSchool')
  assert.ok(!p.sling)
  advance(game, 0.5)
  assert.ok(schoolStatus(p, game.time).canSkip)
  act(game, friend, 'skipSchool')
  assert.ok(!friend.sling)
  act(game, p, 'skipSchool')
  assert.equal(p.sling.start, game.time)
  assert.ok(!p.inside && !p.playroom && !p.activity)
  advance(game, 3.5)
  assert.ok(p.classroom.until > game.time)
  advance(game, 6)
  assert.ok(atSchool(p) && !p.classroom)
  assert.equal(schoolStatus(p, game.time).done, false)
  act(game, p, 'skipSchool')
  assert.ok(!p.sling)
  game.time = dayLength - step
  game.tick()
  assert.ok(!p.sling && friend.sling)
  game.time = cycle
  const next = schoolStatus(p, game.time)
  assert.ok(next.due && !next.canSkip && !next.late)
})

test('After a kitchen or picnic breakfast, going to class or learning remotely avoids the ride', () => {
  const game = new Game()
  const home = game.addPlayer(),
    picnic = game.addPlayer()
  act(game, home, 'home')
  act(game, home, 'use')
  game.input(home.id, { dx: 1, dz: 0 })
  advance(game, 0.5)
  game.input(home.id, { dx: 0, dz: 0, action: 'use', food: 'berry' })
  Object.assign(picnic, { x: trails[1].x, z: trails[1].z })
  act(game, picnic, 'explore', 'pancakes')
  advance(game, 4.1)
  for (const p of [home, picnic]) {
    assert.ok(schoolStatus(p, game.time).canSkip)
    act(game, p, p === home ? 'remote' : 'goSchool')
    act(game, p, 'work', 'question')
    act(game, p, 'skipSchool')
    assert.ok(!p.sling && !schoolStatus(p, game.time).canSkip)
  }
})

test('A breakfast refusal close to sunset keeps its original launch time. Weekends stay free.', () => {
  const game = new Game()
  const p = game.addPlayer()
  game.time = dayLength - 2
  game.input(p.id, { dx: 0, dz: 0, action: 'breakfast', food: 'taco' })
  advance(game, 1.5)
  act(game, p, 'skipSchool')
  const start = game.time
  advance(game, 1)
  assert.equal(p.sling.start, start)
  advance(game, 9)
  game.time = 5 * cycle
  act(game, p, 'homeDay')
  game.input(p.id, { dx: 1, dz: 0 })
  advance(game, 0.5)
  game.input(p.id, { dx: 0, dz: 0, action: 'use', food: 'cupcake' })
  assert.equal(p.activity, 'cupcake')
  advance(game, 1.5)
  act(game, p, 'skipSchool')
  assert.ok(p.inside && !p.sling && !schoolStatus(p, game.time).canSkip)
})

test('Dawn advances the school week, weekends are free and the next Monday is a new register', () => {
  const game = new Game()
  const p = game.addPlayer()
  for (const [day, name] of [
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
    'Sunday',
    'Monday',
  ].entries()) {
    const weekend = day === 5 || day === 6
    assert.deepEqual(schoolDate(game.time), { day, name, weekend })
    assert.equal(schoolStatus(p, game.time).due, !weekend)
    if (weekend) {
      act(game, p, 'homeDay')
      assert.equal(p.inside, true)
    } else {
      act(game, p, 'goSchool')
      act(game, p, 'work', 'question')
      assert.equal(p.attended, day)
    }
    game.time = day * cycle + dayLength - step
    game.tick()
    assert.equal(p.sling, undefined)
    game.time = (day + 1) * cycle
  }
})

test('One question attempt, drawing or music note counts at school or remotely. Visiting alone does not.', () => {
  const game = new Game()
  const pupils = ['question', 'music', 'art', 'question', 'art', 'music', 'nothing', 'no visit'].map(
    (kind, i) => {
      const p = game.addPlayer()
      if (i < 7) act(game, p, i < 3 ? 'remote' : 'goSchool')
      if (i !== 6) act(game, p, 'work', i === 7 ? 'question' : kind)
      return p
    },
  )
  game.time = dayLength - step
  game.tick()
  pupils.forEach((p, i) => {
    assert.equal(!!p.sling, i >= 6)
    if (i < 6) assert.equal(p.attended, 0)
  })
  assert.equal(pupils[0].playroom, true)
  assert.ok(atSchool(pupils[3]))
})

test('A missed weekday launches both twins, enforces one time out, then opens school and returns control', () => {
  for (let day = 0; day < 5; day++) {
    const game = new Game()
    game.time = day * cycle
    const p = game.addPlayer()
    act(game, p, 'remote')
    act(game, p, 'train')
    game.time += dayLength - step
    game.tick()
    assert.ok(p.sling)
    assert.ok(!p.playroom && !p.inside && !p.toys)
    advance(game, 2.25)
    assert.ok(p.y > 9)
    act(game, p, 'home')
    assert.ok(p.sling)
    advance(game, 1.3)
    assert.ok(atSchool(p))
    assert.ok(p.classroom.until > game.time + 5)
    act(game, p, 'yard')
    act(game, p, 'remote')
    act(game, p, 'work', 'art')
    game.input(p.id, { dx: 1, dz: 1 })
    advance(game, 5)
    assert.equal(p.classroom.x, -0.75)
    assert.equal(p.attended, undefined)
    advance(game, 1)
    assert.equal(p.classroom, undefined)
    assert.ok(atSchool(p))
    assert.equal(game.frame().events.at(-1).action, 'goSchool')
    act(game, p, 'work', 'art')
    assert.equal(p.attended, day)
    advance(game, 3)
    assert.ok(!p.sling)
  }
})

test('A full room can miss the same bell, finish time out and start tag with space for every twin', () => {
  const game = new Game()
  const players = Array.from({ length: 8 }, () => game.addPlayer())
  game.time = dayLength - step
  game.tick()
  assert.ok(players.every((p) => p.sling))
  advance(game, 4)
  assert.ok(players.every((p) => p.classroom.until > game.time))
  advance(game, 6)
  assert.ok(players.every((p) => atSchool(p) && !p.classroom))
  const spots = []
  for (const p of players) {
    act(game, p, 'classRun')
    const { x, z } = p.classroom
    for (const [a, b] of [
      [x, z],
      [x + 1.42, z - 0.14],
    ]) {
      assert.ok(spots.every(([u, v]) => Math.hypot(u - a, v - b) > 1.3))
      spots.push([a, b])
    }
  }
})

test('Class tag uses shared positions, hides private activities and marks only active runners present', () => {
  const game = new Game()
  const a = game.addPlayer(),
    b = game.addPlayer(),
    c = game.addPlayer()
  act(game, c, 'classRun')
  assert.equal(c.classroom, undefined)
  for (const p of [a, b]) {
    act(game, p, 'goSchool')
    act(game, p, 'classRun')
  }
  const r = runner(0, 0)
  Object.assign(a.classroom, { x: r.x, z: r.z })
  game.input(a.id, { dx: 1, dz: 0 })
  game.tick()
  assert.equal(a.classroom.score, 1)
  assert.equal(a.attended, 0)
  assert.equal(b.attended, undefined)
  const frame = game.frame()
  assert.equal(privateFrame(frame, b.id).players[0].classroom.x, a.classroom.x)
  assert.equal(privateFrame(frame, c.id).players[0].classroom, undefined)
  advance(game, 3)
  assert.equal(a.classroom.x, 8.18)
  act(game, a, 'yard')
  assert.ok(atSchool(a) && !a.classroom)
  assert.ok(b.classroom)
})

test('Joining during the last moments of the opening day leaves time to see the story', () => {
  const game = new Game()
  game.time = dayLength - 3
  const p = game.addPlayer()
  advance(game, 3)
  assert.equal(p.sling, undefined)
  game.time = cycle
  assert.ok(schoolStatus(p, game.time).due)
})
