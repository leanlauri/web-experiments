import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game, step } from '../src/village.js'
import { rooms, openFloor, interaction, bedFor } from '../src/house.js'
import { newcomers, twinOf, siblingsOf, sleepingBags } from '../src/family.js'
import { classmates, morningBreak } from '../src/classGames.js'
import { clubRound, clubs } from '../src/clubs.js'
import { subjects, width, height } from '../src/portraits.js'
import { ArtBoard } from '../server/artBoard.js'
import { cycle, dayLength } from '../src/daylight.js'
function input(g, p, action, options = {}) {
  g.input(p.id, { dx: 0, dz: 0, action, ...options })
}

test('Both pairs of siblings are reciprocal and all the new pupils join the class', () => {
  for (const character of ['Main Character', 'Butko', 'Butmin', 'Butsley']) {
    assert.notEqual(twinOf(character), character)
    assert.equal(twinOf(twinOf(character)), character)
  }
  for (const name of newcomers) assert.ok(classmates.includes(name))
})

test('All room destinations connect by open floor. A room shortcut cannot take you into another house', () => {
  const g = new Game(),
    p = g.addPlayer()
  input(g, p, 'room', { choice: 1 })
  assert.ok(!p.inside)
  input(g, p, 'home')
  input(g, p, 'use')
  const queue = [[0, 3]],
    visited = new Set()
  for (const [x, z] of queue) {
    for (const [u, v] of [
      [x + 0.25, z],
      [x - 0.25, z],
      [x, z + 0.25],
      [x, z - 0.25],
    ]) {
      const key = u + ',' + v
      if (visited.has(key) || !openFloor(u, v, false)) continue
      queue.push([u, v])
      visited.add(key)
    }
  }
  for (const [choice, [name, , x, z]] of rooms.entries()) {
    if (name !== 'Playroom')
      assert.ok(
        queue.some(([a, b]) => Math.hypot(a - x, b - z) < 0.25),
        name,
      )
    input(g, p, 'room', { choice })
    assert.equal(p.x, x)
    assert.equal(p.z, z)
    assert.ok(openFloor(p.x, p.z, p.playroom))
    assert.ok(interaction(p, p.twin), name)
    for (let i = 0; i < 8; i++) g.tick()
  }
  input(g, p, 'room', { choice: 900 })
  assert.equal(p.x, rooms.at(-1)[2])
  input(g, p, 'room', { choice: 1 })
  input(g, p, 'stink')
  input(g, p, 'use')
  assert.equal(p.activity, 'brush')
  assert.equal(p.stink, 100)
  for (let i = 0; i < 130; i++) g.tick()
  assert.equal(p.activity, '')
})

test('Night and daytime sleep use the chosen bed and leave both twins on the floor', () => {
  for (const choice of [0, 4, 5])
    for (const night of [true, false]) {
      const g = new Game()
      if (night) g.time = dayLength + 1
      const p = g.addPlayer()
      input(g, p, 'home')
      input(g, p, 'use')
      input(g, p, 'room', { choice })
      const bed = bedFor(p)
      assert.ok(Math.abs(bed.x - rooms[choice][2]) < 3)
      input(g, p, 'use')
      assert.equal(p.activity, 'sleep')
      assert.equal(bedFor(p), bed)
      assert.equal(p.finish - g.time, night ? 39 : 4)
      for (let i = 0; i < 10; i++) g.tick()
      input(g, p, 'use')
      assert.equal(p.activity, '')
      assert.ok(openFloor(p.x, p.z, false))
      assert.ok(openFloor(p.twin.x, p.twin.z, false))
    }
})

test('The club rounds are solvable, earn attendance at a desk, and vary their tasks', () => {
  for (const id of Object.keys(clubs)) {
    const g = new Game(),
      p = g.addPlayer()
    input(g, p, 'work', { kind: id })
    assert.equal(p.attended, undefined)
    input(g, p, 'remote')
    input(g, p, 'work', { kind: id })
    assert.equal(p.attended, 0)
    const rounds = new Set()
    for (let day = 0; day < 25; day++) {
      const round = clubRound(id, day, day % 3)
      if (round.target) assert.ok(round.choices.includes(1) && round.target > 0)
      else for (const answer of round.answer) assert.ok(round.choices.includes(answer), id)
      rounds.add(JSON.stringify(round))
    }
    assert.ok(rounds.size >= 3)
  }
})

test('A morning time out is shared by all games and never restarts with a new activity', () => {
  const reasons = new Set(),
    children = new Set()
  for (let day = 0; day < 18; day++) {
    const away = morningBreak(day * cycle)
    assert.equal(morningBreak(day * cycle + 45), undefined)
    if (day % 7 >= 5 || day % 14 >= 9) {
      assert.equal(away, undefined)
      continue
    }
    children.add(classmates[away.child])
    reasons.add(away.reason)
    const g = new Game()
    g.time = day * cycle
    for (const kind of ['mail', 'tag', 'dance', 'hunt']) {
      const pupil = g.addPlayer()
      input(g, pupil, 'goSchool')
      input(g, pupil, 'classRun', { kind })
    }
    g.tick()
    assert.equal(Object.keys(g.games).length, 4)
    for (const game of Object.values(g.games)) {
      assert.equal(game.bots[away.child].rest, away.reason)
      assert.equal(game.bots.filter((b) => b.rest).length, 1)
    }
    const mail = [...g.players.values()][0]
    assert.notEqual(mail.classroom.recipient, away.child)
    g.time += 45
    g.tick()
    for (const game of Object.values(g.games)) assert.ok(game.bots.every((b) => !b.rest))
  }
  assert.equal(reasons.size, 2)
  assert.equal(children.size, classmates.length)
})

test('All classmates keep playing after roll call. Players can deliver mail for a grade', () => {
  const g = new Game()
  g.time = 60
  const p = g.addPlayer()
  input(g, p, 'goSchool')
  input(g, p, 'classRun', { kind: 'mail' })
  g.tick()
  const { bots } = g.games.mail
  for (let i = 0; i < 60 / step; i++) {
    g.tick()
    assert.ok(bots.every((b) => !b.rest))
  }
  assert.equal(p.attended, undefined)
  for (let i = 1; i <= 3; i++) {
    const { x, z } = bots[p.classroom.recipient]
    Object.assign(p.classroom, { x, z })
    input(g, p, undefined, { dx: 0.4 })
    g.tick()
    assert.equal(p.classroom.score, i)
  }
  assert.ok(p.classroom.won)
  assert.equal(p.attended, 0)
})

test('A private picture is a fixed palette grid, visible only to pupils in Art until the artist leaves', () => {
  const g = new Game()
  const peers = new Map()
  const board = new ArtBoard(peers)
  function student() {
    const messages = []
    const player = g.addPlayer()
    const peer = { player, messages, socket: { send: (m) => messages.push(JSON.parse(m).artWall) } }
    peers.set(player.id, peer)
    return peer
  }
  const a = student(),
    b = student(),
    other = student()
  const open = { kind: 'open' }
  board.handle(a, open, true)
  assert.equal(a.messages.length, 0)
  input(g, a.player, 'goSchool')
  input(g, b.player, 'remote')
  board.handle(a, open, true)
  board.handle(b, open, true)
  const picture = { kind: 'picture', pixels: '2'.repeat(width * height) }
  board.handle(a, picture, false)
  board.handle(a, { ...picture, pixels: '0'.repeat(width * height - 1) + 'x' }, true)
  board.handle(a, { kind: 'portrait', choice: subjects.length }, false)
  assert.deepEqual(b.messages, [[]])
  board.handle(a, picture, true)
  assert.equal(b.messages.at(-1)[0].pixels, picture.pixels)
  assert.equal(other.messages.length, 0)
  assert.ok(!JSON.stringify(g.frame()).includes(picture.pixels))
  board.leave(a)
  assert.deepEqual(b.messages.at(-1), [])
  board.handle(b, { kind: 'portrait', choice: 2 }, false)
  assert.equal(b.messages.at(-1)[0].subject, 2)
})

test('The four siblings stay together regardless of which one is selected', () => {
  const members = ['Main Character', 'Butko', 'Butmin', 'Butsley']
  for (const member of members)
    assert.deepEqual(new Set([member, twinOf(member), ...siblingsOf(member)]), new Set(members))
})

test('Mrs. Key takes volunteers at school and both twins need a snack, play and rest in order', () => {
  const g = new Game(),
    p = g.addPlayer()
  input(g, p, 'volunteer')
  assert.equal(p.care, undefined)
  input(g, p, 'goSchool')
  input(g, p, 'volunteer')
  assert.equal(p.care, 0)
  assert.equal(p.attended, 0)
  input(g, p, 'disco')
  assert.equal(p.care, 0)
  input(g, p, 'room', { choice: 3 })
  input(g, p, 'use', { food: 'taco' })
  assert.equal(p.care, 1)
  input(g, p, 'playroom')
  input(g, p, 'train')
  assert.equal(p.care, 2)
  input(g, p, 'camp', { kind: 'Bao Bun' })
  assert.equal(p.camp.guest, 'Bao Bun')
  input(g, p, 'lightsOut')
  assert.equal(p.care, 3)
  assert.ok(sleepingBags(p))
  assert.ok(g.time > dayLength)
  g.time = cycle - step
  g.tick()
  assert.equal(p.camp, undefined)
  assert.equal(p.activity, '')
})

test('Family fun from the outdoor menu takes everyone to the new room', () => {
  for (const action of ['picnic', 'disco']) {
    const g = new Game(),
      p = g.addPlayer()
    input(g, p, action)
    assert.equal(p.activity, action)
    assert.ok(p.inside && p.x > 18)
    assert.equal(interaction(p).action, 'family')
  }
})

test('All cottages support family sleepovers. Guests cannot skip school or move a shared clock', () => {
  for (const choice of [undefined, 0, 1, 2, 3]) {
    const g = new Game(),
      p = g.addPlayer()
    if (choice !== undefined) input(g, p, 'visit', { choice })
    input(g, p, 'camp', { kind: 'mystery' })
    assert.equal(p.camp, undefined)
    input(g, p, 'camp')
    assert.equal(p.visit, choice)
    assert.ok(p.camp)
    input(g, p, 'lightsOut')
    assert.ok(sleepingBags(p))
    assert.equal(g.time, 0)
    g.time = dayLength - step
    g.tick()
    assert.ok(p.sling)
    assert.equal(p.camp, undefined)
  }
  const g = new Game(),
    p = g.addPlayer()
  g.addPlayer()
  input(g, p, 'goSchool')
  input(g, p, 'volunteer')
  input(g, p, 'camp', { kind: 'Bear' })
  input(g, p, 'lightsOut')
  assert.ok(sleepingBags(p))
  assert.equal(g.time, 0)
  input(g, p, 'use')
  input(g, p, 'endCamp')
  assert.equal(p.camp, undefined)
})
