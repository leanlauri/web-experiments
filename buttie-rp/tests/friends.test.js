import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, privateFrame, limit, distance, step } from '../src/village.js'
import { neighbours, friendDoors, interaction, furniture } from '../src/house.js'
import { calendar, cycle, dayLength, nextDay, seasons } from '../src/daylight.js'
import { schoolStatus } from '../src/attendance.js'
import { stars, starCount, forecast } from '../src/travel.js'

function enter(day = 0) {
  const g = new Game()
  g.time = day * cycle
  const p = g.addPlayer()
  const act = (action, choice, kind) => g.input(p.id, { dx: 0, dz: 0, action, choice, kind })
  return { g, p, act }
}
function advance(g, seconds) {
  for (let i = 0; i < Math.round(seconds / step); i++) g.tick()
}

test('Four permanent houses have accessible front doors and keep all eight player slots', () => {
  const { g, p, act } = enter()
  for (let i = 1; i < 8; i++) assert.equal(g.addPlayer().id, i + 1)
  assert.equal(limit, 8)
  assert.equal(g.addPlayer(), undefined)
  assert.deepEqual(
    neighbours.map((n) => n.name),
    ['Zip', 'Snorlax', 'William', 'Ferrandina'],
  )
  for (const [i, { name }] of neighbours.entries()) {
    act('porch', i)
    advance(g, 0.3)
    assert.equal(distance(p, friendDoors[i]), 0)
    assert.deepEqual(interaction(p), { action: 'knock', choice: i, label: 'Visit ' + name })
    act('visit', i)
    g.tick()
    assert.equal(p.visit, i)
    assert.ok(p.inside && g.villagers[i].home)
    const other = privateFrame(g.frame(), 2)
    assert.equal(other.players[0].visit, undefined)
    assert.ok(!other.events.some((e) => e.action === 'visit'))
    for (const seat of furniture) {
      Object.assign(p, { x: seat.x, z: seat.z + (seat.action === 'food' ? -1 : 1) * (seat.d / 2 + 0.65) })
      assert.equal(interaction(p).action, seat.action)
    }
    act('playroom')
    act('blocks')
    act('next')
    assert.ok(p.playroom)
    assert.equal(p.toys.stack, 1)
    act('home')
    g.tick()
    assert.equal(p.visit, undefined)
    assert.equal(distance(p, friendDoors[i]), 0)
    assert.equal(g.villagers[i].home, false)
  }
  act('visit', -1)
  act('visit', 4)
  assert.ok(!p.inside)
})

test('Villagers walk home before night, come back at dawn and stay inside with a visitor', () => {
  const { g, act } = enter(5)
  act('visit', 1)
  g.time += dayLength - 15
  advance(g, 14.9)
  for (const [i, v] of g.villagers.entries()) {
    assert.equal(v.home, true)
    assert.ok(distance(v, friendDoors[i]) < 0.01)
  }
  g.time = 6 * cycle
  advance(g, 1)
  for (const [i, v] of g.villagers.entries()) {
    assert.equal(v.home, i === 1)
    if (i !== 1) assert.ok(distance(v, friendDoors[i]) > 0.8)
  }
})

test('School days allow visits, preserve the personal gallery and still enforce attendance', () => {
  const { g, p, act } = enter()
  act('playdate', 1)
  act('sleepover', 1)
  act('holiday', 0, 'Spain')
  act('calendar', 0, 'Winter')
  assert.ok(!p.inside && !p.trip && g.time === 0)
  act('remote')
  p.toys = { gallery: 5 }
  act('visit', 0)
  assert.equal(p.toys, undefined)
  p.toys = { gallery: 2 }
  act('remote')
  assert.equal(p.visit, undefined)
  assert.equal(p.toys.gallery, 5)
  act('visit', 0)
  g.time = dayLength - step
  g.tick()
  assert.ok(p.sling)
  assert.equal(p.visit, undefined)
})

test('Weekends and half-terms allow parties and sleepovers through dawn, even on Sundays', () => {
  for (const day of [5, 6, 9, 10, 11, 12, 13]) {
    const { g, p, act } = enter(day)
    act('playdate', 0)
    assert.ok(p.playroom)
    act('party')
    assert.equal(p.activity, 'party')
    act('sleepover', 3)
    assert.equal(p.visit, 3)
    assert.ok(!p.playroom)
    act('bedtime')
    assert.equal(p.activity, 'sleep')
    assert.equal(p.finish, (day + 1) * cycle)
    g.time = (day + 1) * cycle - step
    g.tick()
    assert.equal(p.visit, undefined)
    assert.ok(!p.inside)
    assert.equal(distance(p, friendDoors[3]), 0)
    assert.equal(schoolStatus(p, g.time).due, day === 6 || day === 13)
  }
})

test('The calendar cycles through all seasons, respects attendance and cannot skip shared time', () => {
  for (let day = 0; day < 112; day++) {
    for (const kind of ['weekend', ...seasons]) {
      const target = nextDay(day, kind)
      assert.ok(target > day && target <= day + 56)
      const date = calendar(target * cycle)
      if (kind === 'weekend') assert.equal(date.name, 'Saturday')
      else {
        assert.equal(date.season, kind)
        assert.equal(date.halfTerm, true)
      }
    }
  }
  const { g, p, act } = enter()
  act('remote')
  act('work', 0, 'question')
  g.input(p.id, { dx: 0, dz: 0, action: 'calendar', kind: 'Winter' }, false)
  assert.equal(g.time, 0)
  act('calendar', 0, 'Winter')
  assert.equal(g.time, 51 * cycle)
  g.addPlayer()
  act('calendar', 0, 'tomorrow')
  assert.equal(g.time, 51 * cycle)
  act('sleepover', 1)
  act('bedtime')
  assert.equal(g.time, 51 * cycle)
})

test('Trips share a forecast and only show players in the same country. School resumes on return', () => {
  const { g, p, act } = enter(5)
  act('holiday', 0, 'Finland')
  assert.ok(!p.trip)
  g.time = 51 * cycle
  const b = g.addPlayer(),
    c = g.addPlayer()
  act('holiday', 0, 'Finland')
  assert.ok(p.trip)
  for (const [player, kind] of [
    [b, 'Finland'],
    [c, 'Spain'],
  ])
    g.input(player.id, { dx: 0, dz: 0, action: 'holiday', kind })
  g.tick()
  const frame = g.frame()
  assert.deepEqual(
    privateFrame(frame, p.id).players.map((pl) => pl.trip),
    ['Finland', 'Finland', undefined],
  )
  assert.equal(privateFrame(frame, null).events.length, 0)
  assert.equal(privateFrame(frame, b.id).events.length, 2)
  assert.deepEqual(
    [51, 52, 53].map((day) => forecast('Finland', day * cycle).snow),
    [2, 0, 1],
  )
  assert.equal(forecast('Finland', 9 * cycle).snow, undefined)
  assert.equal(forecast('Spain', 51 * cycle).snow, undefined)
  act('home')
  act('goSchool')
  act('visit', 0)
  assert.equal(p.trip, 'Finland')
  for (const [x, z] of stars) {
    Object.assign(p, { x, z })
    g.tick()
  }
  assert.equal(starCount(p), 5)
  assert.equal(starCount(b), 0)
  act('village')
  assert.ok(!p.trip)
  g.time = 56 * cycle - step
  g.tick()
  assert.ok(!b.trip && !c.trip && schoolStatus(b, g.time).due)
})
