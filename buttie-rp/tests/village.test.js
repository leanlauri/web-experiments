import test from 'node:test'
import { countdown, daylight, dayLength, cycle } from '../src/daylight.js'
import { trails, school, worldRadius, villageRadius, loopRadius, outside, trees } from '../src/trails.js'
import assert from 'node:assert/strict'
import { doors, furniture, interaction } from '../src/house.js'
import { Game, characters, distance, houses, limit, readInput, smelly, privateFrame } from '../src/village.js'

function tick(game, count) {
  for (let i = 0; i < count; i++) game.tick()
}

test('Players start fresh and can run without getting stinky until they press Stink', () => {
  const game = new Game()
  const p = game.addPlayer()
  assert.equal(p.stink, 0)
  tick(game, 90)
  game.input(p.id, { dx: 0, dz: -1 })
  tick(game, 60)
  game.input(p.id, { dx: 0, dz: 1 })
  tick(game, 50)
  assert.equal(p.stink, 0)
  assert.ok(game.villagers.every((v) => !v.scared))
  game.input(p.id, { dx: 0, dz: 0, action: 'stink' })
  game.tick()
  assert.equal(p.stink, 100)
  assert.ok(game.villagers.some((v) => v.scared))
  game.input(p.id, { dx: 0, dz: 0, action: 'fart' })
  game.tick()
  assert.ok(p.stink < smelly)
  assert.ok(game.villagers.every((v) => !v.scared))
  assert.ok(game.villagers.some((v) => v.happy > 0))
  assert.deepEqual(
    game.frame().events.map((e) => e.action),
    ['stink', 'fart'],
  )
  assert.deepEqual(game.frame().events, [])
})

test('Poop leaves stink and scared friends alone, even when both players poop', () => {
  const game = new Game(),
    a = game.addPlayer(),
    b = game.addPlayer()
  use(game, a, 'stink')
  use(game, b, 'stink')
  game.tick()
  game.input(a.id, { dx: 0, dz: 0, action: 'poop' })
  game.tick()
  assert.equal(a.stink, 100)
  assert.ok(game.villagers.some((v) => v.scared))
  use(game, b, 'poop')
  game.tick()
  assert.equal(b.stink, 100)
  assert.ok(game.villagers.some((v) => v.scared))
  assert.ok(game.villagers.every((v) => !v.happy))
  use(game, a, 'fart')
  game.tick()
  assert.equal(a.stink, 45)
  assert.ok(game.villagers.some((v) => v.scared))
  use(game, b, 'fart')
  game.tick()
  assert.ok(game.villagers.every((v) => !v.scared))
})

test('Movement and actions have server-side limits', () => {
  assert.equal(readInput({ dx: Infinity, dz: 0 }), undefined)
  assert.equal(readInput({ dx: 0, dz: 0, action: 'constructor' }).action, '')
  const game = new Game(),
    p = game.addPlayer()
  for (const action of ['jump', 'hat', 'hat']) game.input(p.id, { dx: 300, dz: 400, action })
  game.tick()
  assert.ok(p.y > 0)
  assert.ok(p.speed <= 5.001)
  assert.equal(p.hat, true)
  tick(game, 360)
  assert.equal(p.y, 0)
  assert.ok(Math.hypot(p.x, p.z) <= worldRadius + 0.001)
  assert.ok(game.frame().events.length === 2)
  game.input(p.id, { dx: 0, dz: 0, action: 'hat' })
  assert.equal(p.hat, false)
})

test('A player cannot pass through a cottage', () => {
  const game = new Game(),
    p = game.addPlayer()
  const [x, z, r] = houses[1]
  game.input(p.id, { dx: x, dz: z - p.z })
  tick(game, 125)
  assert.ok(distance(p, { x, z }) >= r + 0.71)
  assert.ok(p.z > z)
})

test('Room slots stay distinct when players leave and join', () => {
  const game = new Game()
  for (let i = 0; i < limit; i++) game.addPlayer()
  assert.equal(game.addPlayer(), undefined)
  game.players.delete(2)
  assert.equal(game.addPlayer().id, 2)
  assert.equal(game.players.size, limit)
})

const use = (game, p, action = 'use') => game.input(p.id, { dx: 0, dz: 0, action })

test('All eight numbered doors only admit the matching Butty, preserving their plush and hat', () => {
  const game = new Game()
  assert.equal(doors.length, 8)
  for (let i = 0; i < 8; i++) {
    const p = game.addPlayer()
    use(game, p, 'hat')
    Object.assign(p, doors[(i + 1) % 8])
    use(game, p)
    assert.equal(p.inside, false)
    tick(game, 16)
    use(game, p, 'home')
    assert.equal(distance(p, doors[i]), 0)
    use(game, p)
    assert.equal(p.inside, true)
    assert.equal(game.players.get(i + 1), p)
    assert.equal(p.hat, true)
    tick(game, 16)
    use(game, p, 'home')
    assert.equal(p.inside, false)
    assert.equal(distance(p, doors[i]), 0)
    assert.equal(p.hat, true)
  }
})

test('Indoor actions, position and stink stay out of the street and other homes', () => {
  const game = new Game(),
    a = game.addPlayer(),
    b = game.addPlayer()
  use(game, a, 'home')
  use(game, a)
  use(game, a, 'stink')
  tick(game, 25)
  assert.ok(game.villagers.every((v) => !v.scared))
  use(game, a, 'poop')
  assert.equal(a.stink, 100)
  assert.ok(game.villagers.every((v) => !v.happy))
  const frame = game.frame()
  const outside = privateFrame(frame, b.id)
  assert.deepEqual(outside.players[0], { id: 1, inside: true, displayName: 'Butty 1' })
  assert.ok(outside.events.every((e) => !e.inside))
  assert.equal(privateFrame(frame, a.id).events.at(-1).action, 'poop')
  use(game, b, 'home')
  use(game, b)
  tick(game, 25)
  use(game, b, 'fart')
  assert.equal(privateFrame(game.frame(), a.id).events.length, 0)
})

test('Every activity and the front mat can be reached from the entryway on foot', () => {
  const routes = {
    sleep: [
      [-1, 0, 12],
      [0, -1, 42],
      [-1, 0, 8],
    ],
    flush: [
      [1, 0, 12],
      [0, -1, 42],
    ],
    wash: [
      [1, 0, 12],
      [0, -1, 35],
      [1, 0, 28],
    ],
    sit: [[-1, 0, 17]],
    taco: [[1, 0, 17]],
    exit: [[0, 1, 16]],
  }
  for (const [activity, route] of Object.entries(routes)) {
    const game = new Game(),
      p = game.addPlayer()
    use(game, p, 'home')
    use(game, p)
    for (const [dx, dz, count] of route) {
      game.input(p.id, { dx, dz })
      tick(game, count)
    }
    assert.equal(interaction(p)?.action, activity === 'taco' ? 'food' : activity)
    if (['wash', 'flush'].includes(activity)) use(game, p, 'stink')
    use(game, p)
    if (activity === 'exit') {
      assert.equal(p.inside, false)
      continue
    }
    assert.equal(p.activity, activity)
    if (activity === 'taco') assert.equal(p.stink, 0)
    if (['wash', 'flush'].includes(activity)) assert.equal(p.stink, 0)
    tick(game, 160)
    assert.equal(p.activity, '')
  }
})

test('Sliding along furniture cannot push a player across a room or outside the floor', () => {
  const game = new Game(),
    p = game.addPlayer()
  use(game, p, 'home')
  use(game, p)
  // Two full weekend days of uninterrupted movement in the cottage.
  game.time = 5 * cycle
  for (let i = 0; i < (2 * cycle * 30) / 20; i++) {
    game.input(p.id, { dx: Math.sin(i * 12.39), dz: Math.cos(i * 17.84) })
    for (let j = 0; j < 20; j++) {
      game.tick()
      assert.ok(p.speed <= 4.301 && p.x > -17.27 && p.x < 27.27 && p.z > -5.33 && p.z < 6.73)
      for (const item of furniture)
        assert.ok(Math.abs(item.x - p.x) > item.w / 2 || Math.abs(item.z - p.z) > item.d / 2)
    }
  }
})

test('Walking along the front edge of the bigger house still reaches the kitchen table', () => {
  const game = new Game(),
    p = game.addPlayer()
  use(game, p, 'home')
  use(game, p)
  game.input(p.id, { dx: 0, dz: 1 })
  tick(game, 40)
  assert.equal(interaction(p)?.action, 'exit')
  game.input(p.id, { dx: 1, dz: 0 })
  tick(game, 30)
  assert.equal(interaction(p)?.action, 'food')
})

test('The first prompt after entering or leaving a cottage works immediately', () => {
  const game = new Game(),
    p = game.addPlayer()
  use(game, p, 'home')
  use(game, p)
  game.input(p.id, { dx: 1, dz: 0 })
  tick(game, 9)
  assert.equal(interaction(p)?.action, 'food')
  use(game, p)
  assert.equal(p.activity, 'taco')
  use(game, p, 'home')
  assert.equal(p.inside, false)
  assert.equal(interaction(p)?.action, 'enter')
  use(game, p)
  assert.equal(p.inside, true)
})

test('Character changes are validated, preserve the player and respect house privacy', () => {
  const game = new Game(),
    p = game.addPlayer(),
    friend = game.addPlayer()
  assert.deepEqual(characters, [
    'Main Character',
    'Butko',
    'Zip',
    'Snorlax',
    'William',
    'Ferrandina',
    'Butmin',
    'Butsley',
    'Bear',
    'Bao Bun',
    'Angry Rainbow',
  ])
  assert.equal(p.character, 'Main Character')
  use(game, p, 'hat')
  use(game, p, 'stink')
  for (const character of characters) {
    game.input(p.id, { dx: 0, dz: 0, character })
    const visible = privateFrame(game.frame(), friend.id).players[0]
    assert.equal(visible.character, character)
    assert.equal(visible.hat, true)
    assert.equal(visible.stink, 100)
    assert.equal(visible.id, 1)
  }
  game.input(p.id, { dx: 0, dz: 0, character: 'unknown', hat: 'false', stink: 0 })
  assert.equal(p.character, characters.at(-1))
  assert.equal(p.hat, true)
  assert.equal(p.stink, 100)
  assert.equal(friend.character, 'Main Character')
  assert.equal(friend.stink, 0)
  use(game, p, 'home')
  use(game, p)
  const { x, z } = p
  game.input(p.id, { dx: 0, dz: 0, character: 'Zip', hat: false })
  assert.equal(p.character, 'Zip')
  assert.equal(p.hat, false)
  assert.equal(p.x, x)
  assert.equal(p.z, z)
  assert.deepEqual(privateFrame(game.frame(), friend.id).players[0], {
    id: p.id,
    inside: true,
    displayName: 'Butty 1',
  })
  use(game, p, 'home')
  assert.equal(p.inside, false)
  assert.equal(p.character, 'Zip')
})

test('Names default to the slot, custom names are cleaned, and outfits are shared outside', () => {
  const game = new Game(),
    a = game.addPlayer(),
    b = game.addPlayer()
  assert.equal(a.displayName, 'Butty 1')
  assert.equal(b.displayName, 'Butty 2')
  game.input(b.id, {
    dx: 0,
    dz: 0,
    nickname: '  Zoë   <Star>!  ',
    hat: true,
    hatStyle: 'Crown',
    accessory: 'Daisy',
  })
  const guest = privateFrame(game.frame(), a.id).players[1]
  assert.equal(guest.displayName, 'Zoë Star')
  assert.equal(guest.hatStyle, 'Crown')
  assert.equal(guest.accessory, 'Daisy')
  game.input(b.id, { dx: 0, dz: 0, nickname: 'a'.repeat(50), hatStyle: 'other', accessory: 'constructor' })
  assert.equal(b.displayName.length, 16)
  assert.equal(b.hatStyle, 'Crown')
  assert.equal(b.accessory, 'Daisy')
  game.input(b.id, { dx: 0, dz: 0, nickname: '' })
  assert.equal(b.displayName, 'Butty 2')
  game.players.delete(b.id)
  assert.equal(game.addPlayer().displayName, 'Butty 2')
})

test('Every kitchen snack can be eaten only at the table, without adding stink', () => {
  const game = new Game(),
    p = game.addPlayer()
  use(game, p, 'home')
  use(game, p)
  const eat = (food) => game.input(p.id, { dx: 0, dz: 0, action: 'use', food })
  eat('cupcake')
  assert.equal(p.activity, '')
  game.input(p.id, { dx: 1, dz: 0 })
  tick(game, 16)
  for (const name of ['berry', 'cupcake', 'taco', 'pancakes']) {
    eat(name)
    assert.equal(p.activity, name)
    assert.equal(p.stink, 0)
    tick(game, 50)
    assert.equal(p.activity, '')
  }
})

test('The playroom is reachable on foot, catch waits for a pass and quiet time is untimed', () => {
  const game = new Game(),
    p = game.addPlayer(),
    other = game.addPlayer()
  use(game, p, 'home')
  use(game, p)
  game.input(p.id, { dx: 0, dz: -1 })
  tick(game, 25)
  assert.equal(interaction(p).action, 'playroom')
  use(game, p)
  assert.ok(p.inside && p.playroom)
  assert.equal(interaction(p).action, 'twin')
  use(game, p, 'catch')
  use(game, p, 'pass')
  assert.equal(p.passes, 0)
  tick(game, 45)
  assert.equal(interaction(p, null, game.time).action, 'pass')
  use(game, p, 'pass')
  assert.equal(p.passes, 1)
  tick(game, 170)
  use(game, p, 'pass')
  assert.equal(p.passes, 2)
  game.input(p.id, { dx: 0, dz: 1 })
  game.tick()
  assert.equal(p.activity, '')
  use(game, p, 'quiet')
  tick(game, 1000)
  assert.equal(p.activity, 'quiet')
  const outside = privateFrame(game.frame(), other.id)
  assert.equal(outside.players[0].playroom, undefined)
  assert.ok(outside.events.every((e) => !['pass', 'quiet', 'catch', 'playroom'].includes(e.action)))
  use(game, p, 'finish')
  game.input(p.id, { dx: 0, dz: 1 })
  tick(game, 25)
  assert.equal(interaction(p).action, 'back')
  use(game, p)
  assert.ok(p.inside && !p.playroom)
  use(game, p, 'home')
  assert.ok(!p.inside && !p.playroom)
  assert.equal(p.passes, undefined)
  assert.equal(p.ballAt, undefined)
  assert.equal(p.until.quiet, undefined)
})

test('Butko responds nearby in the village and can join a private playroom', () => {
  const game = new Game(),
    p = game.addPlayer(),
    twin = p.twin
  assert.ok(distance(p, twin) < 3.6)
  assert.equal(interaction(p, twin).action, 'twin')
  use(game, p, 'hello')
  assert.equal(twin.happy, 3)
  use(game, p, 'quiet')
  assert.ok(p.playroom && p.inside)
  game.input(p.id, { dx: 1, dz: 0 })
  game.tick()
  assert.equal(p.activity, '')
  use(game, p, 'home')
  assert.ok(!p.inside)
  assert.equal(distance(p, doors[0]), 0)
})

test('Walk all the way from the village to every clearing and back without teleporting', () => {
  for (const { ux, uz, name } of trails) {
    const game = new Game(),
      p = game.addPlayer()
    p.x = p.z = 0
    game.input(p.id, { dx: ux, dz: uz })
    tick(game, 210)
    assert.ok(outside(p))
    assert.ok(Math.hypot(p.x - ux * 35, p.z - uz * 35) < 0.001, name)
    assert.equal(p.stink, 0)
    assert.ok(game.villagers.every((v) => Math.hypot(v.x, v.z) <= villageRadius + 0.001))
    if (name !== school.name) {
      tick(game, 90)
      assert.ok(Math.abs(Math.hypot(p.x, p.z) - worldRadius) < 0.001, name)
    }
    game.input(p.id, { dx: -ux, dz: -uz })
    tick(game, name === school.name ? 210 : 252)
    assert.ok(Math.hypot(p.x, p.z) < 0.001, name)
  }
})

test('The school door stops walkers, offers the story and keeps them in the shared forest', () => {
  const game = new Game(),
    p = game.addPlayer(),
    friend = game.addPlayer()
  game.input(p.id, { action: 'trail', trail: trails.indexOf(school), dx: 0, dz: 0 })
  assert.notEqual(interaction(p, p.twin)?.action, 'school')
  game.input(p.id, { dx: school.ux, dz: school.uz })
  tick(game, 180)
  assert.equal(interaction(p, p.twin).action, 'school')
  assert.ok(Math.abs(Math.hypot(p.x, p.z) - 36.58) < 0.001)
  assert.ok(p.speed < 0.001)
  assert.ok(distance(p, p.twin) < 3)
  use(game, p)
  assert.ok(outside(p))
  assert.equal(p.activity, '')
  assert.ok(
    privateFrame(game.frame(), friend.id).players.some((player) => player.id === p.id && outside(player)),
  )
})

test('Walk a full lap of the forest loop, with solid tree trunks off the path', () => {
  const game = new Game(),
    p = game.addPlayer()
  p.x = loopRadius
  p.z = 0
  for (let i = 1; i <= 1200; i++) {
    const a = (2 * Math.PI * i) / 1200
    const x = loopRadius * Math.cos(a),
      z = loopRadius * Math.sin(a)
    game.input(p.id, { dx: (x - p.x) * 6, dz: (z - p.z) * 6 })
    game.tick()
    assert.ok(Math.hypot(x - p.x, z - p.z) < 0.001)
  }
  const [x, z, r] = trees[0]
  p.x = x - r - 1
  p.z = z
  game.input(p.id, { dx: 1, dz: 0 })
  tick(game, 10)
  assert.ok(Math.hypot(x - p.x, z - p.z) >= r + 0.719)
})

test('Trail shortcuts preserve players and stink, reject invalid routes and stay outside cottages', () => {
  const game = new Game(),
    p = game.addPlayer(),
    friend = game.addPlayer()
  const walk = (trail) => game.input(p.id, { action: 'trail', dx: 0, dz: 0, trail })
  for (const invalid of [-1, 0.5, trails.length, '0', 'constructor', null, undefined]) walk(invalid)
  assert.equal(game.frame().events.length, 0)
  use(game, p, 'stink')
  walk(1)
  assert.ok(outside(p))
  assert.equal(p.stink, 100)
  const frame = privateFrame(game.frame(), friend.id)
  assert.equal(frame.events.at(-1).action, 'trail')
  assert.equal(frame.players[0].x, p.x)
  assert.equal(frame.players[0].z, p.z)
  tick(game, 10)
  walk(99)
  assert.ok(outside(p))
  use(game, p, 'village')
  assert.equal(outside(p), false)
  assert.equal(game.frame().events.at(-1).action, 'village')
  assert.equal(p.stink, 100)
  use(game, p, 'home')
  use(game, p)
  tick(game, 12)
  const pos = { x: p.x, z: p.z }
  walk(0)
  assert.ok(p.inside)
  assert.equal(distance(p, pos), 0)
})

test('Every village day has six one-minute hours, then 40 seconds of night', () => {
  const game = new Game()
  assert.deepEqual(daylight(0), { night: false, seconds: 360, next: 360, darkness: 0 })
  for (let hour = 0; hour < 6; hour++) {
    const clock = daylight(game.time)
    assert.equal(clock.night, false)
    assert.equal(countdown(clock.seconds), 6 - hour + ':00')
    tick(game, 60 * 30)
  }
  assert.equal(daylight(45).night, false)
  assert.equal(countdown(daylight(300.1).seconds), '1:00')
  assert.equal(countdown(daylight(359.9).seconds), '0:01')
  assert.deepEqual(daylight(game.time), { night: true, seconds: 40, next: 400, darkness: 0.5 })
  assert.equal(daylight(366).darkness, 1)
  assert.equal(daylight(399.999).night, true)
  tick(game, 40 * 30)
  assert.deepEqual(daylight(game.time), { night: false, seconds: 360, next: 760, darkness: 0.5 })
  assert.equal(daylight(759.999).night, false)
  assert.equal(daylight(760).night, true)
  assert.equal(daylight(800).night, false)
})

test('Nighttime sleep lasts until dawn while another player can roam outside', () => {
  const game = new Game(),
    sleeper = game.addPlayer(),
    walker = game.addPlayer()
  use(game, sleeper, 'home')
  use(game, sleeper)
  assert.equal(interaction(sleeper), null)
  game.frame() // Flush the public walk to the door before testing indoor privacy.
  game.time = cycle - 27
  const prompt = () => interaction(sleeper, undefined, game.time)?.label
  assert.equal(prompt(), 'Sleep until morning')
  use(game, sleeper, 'stink')
  use(game, sleeper)
  assert.equal(prompt(), 'Wake up')
  assert.equal(sleeper.finish, cycle)
  assert.equal(sleeper.stink, 100)
  assert.equal(game.time, cycle - 27)
  const frame = privateFrame(game.frame(), walker.id)
  assert.equal(frame.players[0].activity, undefined)
  assert.ok(frame.events.every((e) => e.id !== sleeper.id))
  const { ux, uz } = trails[0]
  game.input(walker.id, { dx: ux, dz: uz, action: 'trail', trail: 0 })
  game.input(walker.id, { dx: ux, dz: uz })
  tick(game, 27 * 30 - 1)
  assert.ok(outside(walker) && Math.hypot(walker.x, walker.z) > 35)
  assert.equal(sleeper.activity, 'sleep')
  game.tick()
  assert.equal(sleeper.activity, '')
  assert.equal(prompt(), 'Take a nap')
  assert.equal(sleeper.stink, 100)
  use(game, sleeper)
  tick(game, 119)
  assert.equal(sleeper.activity, 'sleep')
  game.tick()
  assert.equal(sleeper.activity, '')
})

test('Sleep is optional, respects nearby furniture, and can end by prompt or movement', () => {
  const game = new Game(),
    p = game.addPlayer()
  game.time = dayLength + 15
  use(game, p, 'home')
  assert.equal(interaction(p, undefined, game.time).action, 'enter')
  use(game, p)
  p.x = 3
  assert.equal(interaction(p, undefined, game.time).action, 'food')
  p.x = 0
  use(game, p)
  use(game, p)
  assert.equal(p.activity, '')
  assert.equal(game.frame().events.at(-1).action, 'wake')
  tick(game, 6)
  use(game, p)
  assert.equal(p.activity, 'sleep')
  game.input(p.id, { dx: 1, dz: 0 })
  game.tick()
  assert.equal(p.activity, '')
  assert.equal(p.finish, undefined)
  assert.equal(daylight(game.time).night, true)
  use(game, p, 'playroom')
  assert.equal(interaction(p, undefined, game.time).action, 'twin')
})
