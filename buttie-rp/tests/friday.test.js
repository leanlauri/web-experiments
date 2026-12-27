import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, privateFrame, step } from '../src/village.js'
import { pads } from '../src/classGames.js'
import { isFriday, dayLength, cycle } from '../src/daylight.js'

function enter(game, action) {
  const pupil = game.addPlayer()
  game.input(pupil.id, { dx: 0, dz: 0, action })
  return pupil
}

test('Friday fun runs from Friday dawn to Saturday dawn every week', () => {
  for (const week of [0, 1, 7]) {
    const dawn = (4 + week * 7) * cycle
    for (const offset of [-0.001, 0, dayLength, cycle - 0.001, cycle]) {
      const game = new Game()
      game.time = dawn + offset
      const friday = offset >= 0 && offset < cycle
      assert.equal(isFriday(game.time), friday)
      const pupil = enter(game, 'goSchool')
      game.input(pupil.id, { dx: 0, dz: 0, action: 'classRun', kind: 'rush' })
      assert.equal(pupil.classroom?.mode, friday ? 'rush' : undefined)
      for (const kind of ['cakes', 'pairs']) {
        for (const action of ['remote', 'goSchool']) {
          const child = enter(game, action)
          assert.equal(child.attended, undefined)
          game.input(child.id, { dx: 0, dz: 0, action: 'work', kind })
          assert.equal(child.attended, friday ? 4 + week * 7 : undefined)
        }
      }
    }
  }
})

test('Rainbow Rush shares targets but awards each child just once per round', () => {
  const game = new Game()
  game.time = 4 * cycle
  const a = enter(game, 'goSchool')
  const b = enter(game, 'goSchool')
  const home = enter(game, 'remote')
  for (const child of [a, b, home]) game.input(child.id, { dx: 0, dz: 0, action: 'classRun', kind: 'rush' })
  game.tick()
  const room = game.games.rush
  assert.equal(home.classroom, undefined)
  assert.equal(privateFrame(game.frame(), home.id).games, undefined)
  assert.equal(room.bots.length, 4)
  assert.equal(a.attended, undefined)
  const visited = new Set()
  for (let i = 0; i < 3; i++) {
    for (const child of [a, b])
      assert.equal(privateFrame(game.frame(), child.id).games.rush.target, room.target)
    visited.add(room.target)
    const { x, z } = pads[room.target]
    for (const child of [a, b]) {
      Object.assign(child.classroom, { x, z })
      game.input(child.id, { dx: child === a || i === 1 ? 1 : 0, dz: 0 })
    }
    game.tick()
    game.tick()
    assert.equal(a.classroom.score, i + 1)
    assert.equal(b.classroom.score, i === 0 ? 0 : 1)
    assert.equal(!!a.classroom.won, i === 2)
    if (i === 0) assert.equal(b.attended, undefined)
    assert.equal(a.attended, 4)
    game.time = room.next
    game.tick()
  }
  assert.equal(visited.size, 3)
  assert.ok(!b.classroom.won)
  game.time = 5 * cycle - step
  game.tick()
  assert.equal(game.games.rush, undefined)
  for (const child of [a, b]) {
    assert.equal(child.classroom, undefined)
    assert.equal(child.attended, 4)
    assert.ok(game.events.some((e) => e.id === child.id && e.action === 'goSchool'))
  }
})
