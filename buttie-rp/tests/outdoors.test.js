import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, privateFrame } from '../src/village.js'
import { trails, trees, markers, worldPoint } from '../src/trails.js'
import { surroundings, activity, outdoorPrompt } from '../src/outdoors.js'
import { forestPose, forestShot, swingAngle } from '../src/forestPlay.js'
import { subjects, answer, readWork, earned, graduated } from '../src/schoolwork.js'

function moveTo(player, [x, z]) {
  Object.assign(player, { x, z })
}
function explore(game, p, kind) {
  game.input(p.id, { dx: 0, dz: 0, action: 'explore', kind })
}
test('Every outdoor activity has a reachable prompt, finite poses for both plushies and a shared start time', () => {
  const seen = new Set()
  for (const trail of trails) {
    const area = surroundings(trail)
    for (const kind of [...area.here, ...area.nature]) {
      const game = new Game(),
        p = game.addPlayer(),
        other = game.addPlayer()
      moveTo(p, [trail.x, trail.z])
      p.stink = 100
      assert.ok(['explore', 'school'].includes(outdoorPrompt(p).action))
      explore(game, p, kind)
      assert.equal(p.outing.kind, kind)
      assert.equal(other.outing, undefined)
      assert.equal(p.outing.start, game.time)
      const frame = privateFrame(game.frame(), other.id)
      assert.equal(frame.players.find((player) => player.id === p.id).outing.kind, kind)
      assert.equal(frame.events[0].kind, kind)
      for (const dt of [0.1, 0.84, 1.56, 2.25]) {
        for (const twin of [false, true]) {
          const pose = forestPose(p, game.time + dt, twin)
          assert.ok(Object.values(pose).every(Number.isFinite), kind)
        }
      }
      for (const aspect of [0.47, 1.68])
        assert.ok(Object.values(forestShot(p, aspect)).every(Number.isFinite))
      if (kind === 'swing') {
        const rider = forestPose(p, 1, false)
        assert.ok(Math.abs(rider.y - (4.67 - 3.83 * Math.cos(swingAngle(1)))) < 0.001)
      }
      const { duration } = activity(kind)
      for (let i = 0; i < 30 * (duration || 8) + 2; i++) game.tick()
      assert.equal(!!p.outing, !duration, kind)
      game.input(p.id, { dx: 1, dz: 0 })
      game.tick()
      assert.equal(p.outing, undefined)
      assert.equal(p.stink, 100)
      seen.add(kind)
    }
  }
  assert.ok(seen.size >= 25)
})

test('All trees and signs can be used nearby, but choices cannot be sent from another trail or indoors', () => {
  const game = new Game(),
    p = game.addPlayer()
  for (const kind of ['swing', 'ducks', 'sign', 'berries', 'leaves', 'constructor']) explore(game, p, kind)
  assert.equal(p.outing, undefined)
  for (const trail of trails) {
    for (const [x, z] of markers) {
      moveTo(p, worldPoint(trail, x - 1.6, z))
      explore(game, p, 'sign')
      assert.equal(p.outing.kind, 'sign')
      assert.equal(p.outing.trail, trails.indexOf(trail))
      game.time++
    }
  }
  for (const [i, [x, z, r]] of trees.entries()) {
    moveTo(p, [x - r - 0.8, z])
    explore(game, p, 'leaves')
    assert.equal(p.outing.tree, i)
    game.time++
  }
  moveTo(p, [trails[3].x, trails[3].z])
  explore(game, p, 'petals')
  const original = p.outing
  explore(game, p, 'petals')
  assert.equal(p.outing, original)
  explore(game, p, 'swing')
  assert.equal(p.outing.kind, 'swing')
  game.time++
  explore(game, p, 'ducks')
  assert.equal(p.outing.kind, 'swing')
  game.input(p.id, { action: 'home', dx: 0, dz: 0 })
  assert.equal(p.outing, undefined)
  game.input(p.id, { action: 'use', dx: 0, dz: 0 })
  assert.ok(p.inside)
  explore(game, p, 'butterflies')
  assert.equal(p.outing, undefined)
})

test('Grades require all correct answers. Mistakes can be corrected and saved work resumes', () => {
  let scores = readWork(null)
  assert.deepEqual(readWork('oops'), scores)
  assert.deepEqual(readWork('[4,-1,"3"]'), scores)
  for (const [i, { work }] of subjects.entries()) {
    for (const [j, [, , choices, correct, hint]] of work.entries()) {
      assert.equal(earned(scores, i), false)
      assert.equal(graduated(scores), false)
      assert.ok(hint)
      assert.equal(choices.filter((x) => x === correct).length, 1)
      assert.equal(
        answer(
          scores,
          i,
          choices.find((x) => x !== correct),
        ),
        false,
      )
      assert.equal(scores[i], j)
      assert.equal(answer(scores, i, correct), true)
      scores = readWork(JSON.stringify(scores))
      assert.equal(scores[i], j + 1)
    }
    assert.ok(earned(scores, i))
    assert.equal(answer(scores, i, undefined), false)
  }
  assert.ok(graduated(scores))
})
