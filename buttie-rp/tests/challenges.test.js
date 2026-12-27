import { test } from 'node:test'
import assert from 'node:assert/strict'
import { challenges, challengeRound, directions, walk } from '../src/challenges.js'
import { Game, step, privateFrame } from '../src/village.js'
import { bubbleAt, bubbleDelay } from '../src/classGames.js'
import { activities, reportCard, schoolKey } from '../src/schoolwork.js'
import { games } from '../src/metrics.js'

const newIds = [...Object.keys(challenges), 'race', 'bubbles']
test('All old grades remain on the certificate with six independent additions', () => {
  const keys = new Set(
    Object.keys(activities)
      .filter((id) => !newIds.includes(id))
      .map((id) => schoolKey + '-' + id),
  )
  const grades = () => reportCard([3, 3, 3], { getItem: (key) => (keys.has(key) ? 'A+' : null) })
  assert.equal(grades().length, 17)
  for (const id of newIds) {
    const before = grades()
    assert.equal(games[id], activities[id].name)
    assert.ok(!before.includes(activities[id].name))
    keys.add(schoolKey + '-' + id)
    assert.equal(grades().length, before.length + 1)
    assert.ok(before.every((name) => grades().includes(name)))
  }
  assert.equal(new Set(grades()).size, 23)
})

test('All maze layouts have a path to the star and the other challenges have unique solutions', () => {
  for (let seed = 0; seed < 120; seed++) {
    for (let i = 0; i < 3; i++) {
      const { cells, start, goal } = challengeRound('maze', seed, i)
      assert.ok(start >= 0 && goal >= 0)
      const reached = new Set([start])
      for (const pos of reached) {
        for (const direction of Object.keys(directions)) {
          const next = walk(cells, pos, direction)
          assert.notEqual(cells[next], '#')
          assert.ok(Math.abs((next % 4) - (pos % 4)) <= 1)
          reached.add(next)
        }
      }
      assert.ok(reached.has(goal))
      const memory = challengeRound('memory', seed, i)
      assert.equal(new Set(memory.tray).size, i + 4)
      assert.deepEqual(
        memory.choices.filter((item) => memory.tray.includes(item)),
        [memory.answer],
      )
      const mix = challengeRound('mix', seed, i)
      assert.equal(new Set(mix.answer).size, 2)
      assert.ok(mix.answer.every((colour) => mix.choices.includes(colour)))
      const clock = challengeRound('tellTime', seed, i)
      assert.equal(new Set(clock.choices).size, 3)
      assert.ok(clock.choices.includes(clock.hour + ':' + String(clock.minute).padStart(2, '0')))
    }
  }
})

test('Each new puzzle gives attendance at a desk only, including remote learning', () => {
  for (const kind of Object.keys(challenges)) {
    const g = new Game(),
      p = g.addPlayer()
    g.input(p.id, { dx: 0, dz: 0, action: 'work', kind })
    assert.equal(p.attended, undefined)
    g.input(p.id, { dx: 0, dz: 0, action: 'remote' })
    g.input(p.id, { dx: 0, dz: 0, action: 'work', kind })
    assert.equal(p.attended, 0)
  }
})

function join(game, kind) {
  const p = game.addPlayer()
  game.input(p.id, { dx: 0, dz: 0, action: 'goSchool' })
  game.input(p.id, { dx: 0, dz: 0, action: 'classRun', kind })
  return p
}

test('A ribbon scores once per crossing and the timer stops after the third length', () => {
  const g = new Game(),
    a = join(g, 'race'),
    b = join(g, 'race')
  for (let i = 0; i < 3; i++) {
    g.input(a.id, { dx: i === 1 ? -1 : 1, dz: 0 })
    for (let k = 0; k < 4 / step; k++) g.tick()
    assert.equal(a.classroom.score, i + 1)
    assert.equal(!!a.classroom.won, i === 2)
  }
  const time = a.classroom.finish
  assert.ok(time > 0)
  assert.equal(b.classroom.started, undefined)
  assert.equal(b.attended, undefined)
  assert.equal(a.attended, 0)
  g.input(a.id, { dx: -1, dz: 0 })
  for (let k = 0; k < 4 / step; k++) g.tick()
  assert.equal(a.classroom.finish, time)
  assert.equal(a.classroom.score, 3)
})

test('A bubble pops once in a shared room. The class total never awards a bystander an A+', () => {
  const g = new Game(),
    a = join(g, 'bubbles'),
    b = join(g, 'bubbles')
  g.tick()
  const room = g.games.bubbles
  for (let i = 0; i < 3; i++) {
    const spot = bubbleAt(i, g.time - room.start)
    for (const p of [a, b]) {
      Object.assign(p.classroom, spot)
      g.input(p.id, { dx: 0.1, dz: 0 })
    }
    g.tick()
    assert.equal(room.ready[i], g.time + bubbleDelay)
    assert.equal(privateFrame(g.frame(), b.id).games.bubbles.total, i + 1)
    assert.equal(a.classroom.score, i + 1)
    assert.equal(b.classroom.score, 0)
  }
  assert.ok(a.classroom.won)
  assert.equal(b.classroom.won, undefined)
  assert.equal(a.attended, 0)
})
