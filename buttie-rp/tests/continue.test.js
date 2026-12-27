import test from 'node:test'
import assert from 'node:assert/strict'
import { cycle, daylight, schoolDate } from '../src/daylight.js'
import { Game, limit, privateFrame } from '../src/village.js'
import { Visits, gracePeriod } from '../server/visits.js'
import { lastGame, restoreLocal, saveGame, saveKey } from '../src/save.js'

function storage(t) {
  const values = new Map()
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      setItem: (key, value) => values.set(key, value),
      getItem: (key) => values.get(key),
    },
  })
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original)
    else delete globalThis.localStorage
  })
  return values
}

test('A local save restores the school day, class score and gallery, without held inputs or old events', (t) => {
  storage(t)
  const game = new Game()
  game.time = 4 * cycle + 14
  const p = game.addPlayer()
  game.gallery.set(p, 5)
  for (const [action, kind] of [['goSchool'], ['work', 'question'], ['classRun', 'rush']])
    game.input(p.id, { dx: 0, dz: 0, action, kind })
  game.input(p.id, { dx: 1, dz: 0 })
  game.tick()
  p.classroom.score = 2
  saveGame({ local: true, id: p.id, game, frame: game.frame() }, 0.9, 0.2)
  const data = lastGame()
  assert.equal(data.yaw, 0.9)
  assert.equal(data.pitch, 0.2)
  const restored = restoreLocal(data)
  assert.equal(restored.time, game.time)
  const me = restored.players.get(p.id)
  assert.equal(me.attended, 4)
  assert.equal(restored.gallery.get(me), 5)
  assert.equal(me.classroom.score, 2)
  assert.deepEqual(restored.games.rush, game.games.rush)
  assert.equal(restored.frame().events.length, 0)
  restored.tick()
  assert.equal(me.classroom.x, p.classroom.x)
  assert.equal(me.speed, 0)
})

test('Continue keeps the weekday and active timers when opening a shorter-day save', (t) => {
  const values = storage(t)
  const game = new Game()
  const player = game.addPlayer()
  function oldSave(time) {
    values.set(saveKey, JSON.stringify({ time, player, villagers: game.villagers, yaw: 0, pitch: 0 }))
    return restoreLocal(lastGame())
  }
  // Friday, fourteen seconds after dawn. The train and the twins are still playing.
  Object.assign(player, {
    attended: 4,
    inside: true,
    playroom: true,
    activity: 'train',
    toys: { start: 455, speed: 1 },
    thinking: 462,
    finish: 0,
  })
  const friday = oldSave(459)
  const me = friday.players.get(1)
  assert.equal(schoolDate(friday.time).name, 'Friday')
  assert.equal(me.attended, schoolDate(friday.time).day)
  assert.equal(daylight(friday.time).seconds, 346)
  assert.equal(friday.time - me.toys.start, 4)
  assert.equal(me.thinking - friday.time, 3)
  friday.tick()
  assert.equal(me.activity, 'train')
  saveGame({ local: true, id: 1, game: friday, frame: friday.frame() }, 0, 0)
  assert.equal(lastGame().time, friday.time)

  // Old Friday sunset was at 525 and Saturday dawn at 565.
  Object.assign(player, { playroom: false, activity: 'sleep', finish: 565 })
  const night = oldSave(545)
  assert.equal(daylight(night.time).night, true)
  assert.equal(daylight(night.time).seconds, 20)
  assert.equal(night.players.get(1).finish, daylight(night.time).next)
  assert.equal(schoolDate(oldSave(565).time).name, 'Saturday')
})

test('Only the current player can be saved. Corrupt saves and invalid room addresses are ignored', (t) => {
  const values = storage(t)
  const game = new Game()
  const other = game.addPlayer()
  other.displayName = 'Some other player'
  const p = game.addPlayer()
  saveGame(
    {
      id: p.id,
      frame: game.frame(),
      ticket: 'visit.secret',
      bookmark: { key: 'save.' + crypto.randomUUID(), room: '../not-a-room' },
    },
    0,
    0,
  )
  assert.ok(!values.get(saveKey).includes(other.displayName))
  assert.ok(!values.get(saveKey).includes('visit.secret'))
  const data = lastGame()
  assert.equal(data.bookmark, undefined)
  const restored = restoreLocal(data)
  assert.deepEqual([...restored.players.keys()], [p.id])
  for (const broken of ['oops', 'null', '{}', JSON.stringify({ ...data, player: { ...p, id: 100 } })]) {
    values.set(saveKey, broken)
    assert.equal(lastGame(), undefined)
  }
})

test('Continue never replaces a live connection. A saved player can return once, with a different free house', () => {
  const visits = new Visits()
  const host = visits.enter({}, 0)
  const key = host.bookmark
  const guest = visits.enter({}, 0)
  assert.equal(visits.enter({}, 1, key), undefined)
  assert.ok(!JSON.stringify(privateFrame(visits.game.frame(), guest.player.id)).includes(key))
  visits.game.input(host.player.id, { dx: 0, dz: 0, action: 'remote' })
  visits.detach(host, host.socket, 2, true)
  assert.equal(visits.enter({}, 3, host.ticket), undefined)
  const replacement = visits.enter({}, 4)
  assert.equal(replacement.player.id, 1)
  assert.equal(replacement.player.playroom, false)
  const back = visits.enter({}, 5, key)
  assert.equal(back.player.id, 3)
  assert.equal(back.player.displayName, 'Butty 3')
  assert.equal(back.player.playroom, true)
  assert.equal(visits.game.players.get(1), replacement.player)
  assert.notEqual(back.ticket, host.ticket)
  assert.notEqual(back.bookmark, key)
  visits.detach(back, back.socket, 6, true)
  assert.equal(visits.enter({}, 7, key), undefined)
  visits.expire(6 + gracePeriod)
  assert.equal(visits.departed.size, 0)
  assert.equal(visits.enter({}, 7 + gracePeriod, back.bookmark), undefined)
})

test('A full village leaves the save usable, and an interrupted player can return after the app switch window', () => {
  const visits = new Visits()
  const host = visits.enter({}, 0)
  host.player.displayName = 'Sprout'
  visits.detach(host, host.socket, 1, true)
  const fillers = Array.from({ length: limit }, () => visits.enter({}, 2))
  assert.equal(visits.enter({}, 3, host.bookmark), undefined)
  const last = fillers.at(-1)
  visits.detach(last, last.socket, 4, true)
  const back = visits.enter({}, 5, host.bookmark)
  assert.equal(back.player.displayName, 'Sprout')
  assert.equal(back.player.id, limit)
  visits.detach(back, back.socket, 6)
  visits.expire(60000)
  const again = visits.enter({}, 60001, back.bookmark)
  assert.equal(again.player, back.player)
  assert.equal(visits.peers.size, limit)
  assert.equal(visits.enter({}, 60002, back.ticket), undefined)
})

test('Continue keeps the host, toys and holiday progress, and reads the old name', (t) => {
  storage(t)
  const g = new Game()
  g.time = 9 * cycle
  const p = g.addPlayer()
  const act = (action, choice, kind) => g.input(p.id, { dx: 0, dz: 0, action, choice, kind })
  act('playdate', 3)
  act('tent')
  const save = () => saveGame({ frame: g.frame(), game: g, local: true, id: p.id }, 0, 0)
  p.character = 'Ferendina'
  g.villagers[3].name = 'Ferendina'
  save()
  const game = restoreLocal(lastGame())
  assert.equal(game.players.get(1).visit, 3)
  assert.equal(game.players.get(1).activity, 'tent')
  assert.equal(game.players.get(1).character, 'Ferrandina')
  assert.equal(game.villagers[3].name, 'Ferrandina')
  act('holiday', 0, 'Spain')
  p.stars = 3
  save()
  const data = lastGame()
  assert.equal(data.player.trip, 'Spain')
  assert.equal(data.player.stars, 3)
})
