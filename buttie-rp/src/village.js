// The same simulation runs in local practise and in a Cloudflare room.
import { Gatherings, guestView, socialActions } from './gatherings.js'
import { newcomers, familyX, guests, lookAfter, familyGames } from './family.js'
import { daylight, schoolDate, calendar, cycle, dayLength, nextDay, isFriday } from './daylight.js'
import { countries, walkOnHoliday } from './travel.js'
import { markWork, goToSchool, launch, fly, schoolStatus } from './attendance.js'
import { runInClass, moveInClass, updateGames } from './classGames.js'
import {
  rooms,
  relocate,
  homes,
  neighbours,
  friendDoors,
  moveInside,
  useHome,
  visitTwin,
  foods,
  openFloor,
} from './house.js'
import { startOuting, updateOuting } from './outdoors.js'
import { playActions, playWith } from './play.js'
import { accessories, hats, nickname, defaultName } from './profile.js'
import { atSchool, villageRadius, worldRadius, trails, obstacles, outside } from './trails.js'
export const houses = [...homes, ...neighbours.map((n) => n.house)]
const outdoorObstacles = [...houses, ...obstacles]
const green = [
  [6.25, -2.9],
  [-2.95, -4.7],
  [3.5, 0.45],
  [2.48, -5.4],
]
export const friends = neighbours.map(({ name }, i) => [name, ...green[i]])
export const characters = ['Main Character', 'Butko', ...friends.map(([name]) => name), ...newcomers]
export const limit = homes.length
export const appSwitchMs = 30_000
export const returnWindowMs = 5 * 60 * 1000
export const roomAlphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export const smelly = 60
const twinActions = { playroom: 0.22, hello: 1, quiet: 0.35, catch: 0.35, pass: 0.2, finish: 0.2 }
export const cooldowns = {
  ...Object.fromEntries(socialActions.map((action) => [action, 0])),
  volunteer: 0.2,
  camp: 0.2,
  endCamp: 0.2,
  den: 0.2,
  disco: 0.2,
  picnic: 0.2,
  lightsOut: 0.2,
  room: 0.1,
  porch: 0.2,
  visit: 0.2,
  playdate: 0.2,
  sleepover: 0.2,
  party: 0.5,
  bedtime: 0.2,
  holiday: 0.2,
  calendar: 0.2,
  breakfast: 0.15,
  skipSchool: 0,
  goSchool: 0.4,
  remote: 0.4,
  homeDay: 0.4,
  classRun: 0.3,
  yard: 0.3,
  work: 0,
  ...twinActions,
  ...playActions,
  stink: 1.2,
  fart: 1.2,
  poop: 3,
  jump: 0.7,
  hat: 0.35,
  use: 0.15,
  home: 0.15,
  trail: 0.15,
  explore: 0.3,
  village: 0.15,
}
export const step = 1 / 30
export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)

function move(body, dx, dz, dt, radius) {
  const x = body.x,
    z = body.z
  body.x += dx * dt
  body.z += dz * dt
  const nearTrees = Math.hypot(body.x, body.z) > villageRadius - 2
  for (const [cx, cz, r] of nearTrees ? outdoorObstacles : houses) {
    if (Math.abs(body.x - cx) > radius + r || Math.abs(body.z - cz) > radius + r) continue
    const d = Math.hypot(body.x - cx, body.z - cz)
    if (d > 0 && d < radius + r) {
      body.x = cx + ((body.x - cx) * (radius + r)) / d
      body.z = cz + ((body.z - cz) * (radius + r)) / d
    }
  }
  const len = Math.hypot(body.x, body.z)
  const limit = body.id ? worldRadius : villageRadius
  if (len > limit) {
    body.x *= limit / len
    body.z *= limit / len
  }
  body.speed = Math.hypot(body.x - x, body.z - z) / dt
  if (dx || dz) body.angle = Math.atan2(dx, dz)
}

// Keep a personal twin at the player's shoulder. Indoors the camera is fixed,
// so prefer left/right on the screen. Try the other shoulder and then nearby
// gaps at corners. A room change snaps both plushies to their new floor.
function follow(p, dt) {
  const b = p.twin
  b.happy = Math.max(0, b.happy - dt)
  b.angle = p.angle
  const heading = p.inside || p.trip ? 0 : p.yaw
  const side = Math.cos(heading) * (b.x - p.x) - Math.sin(heading) * (b.z - p.z) < 0 ? -1 : 1
  const clear = (x, z) =>
    p.trip
      ? Math.abs(x) < 8.6 && Math.abs(z) < 5.2
      : p.inside
        ? openFloor(x, z, p.playroom)
        : Math.hypot(x, z) <= worldRadius &&
          !outdoorObstacles.some(
            ([cx, cz, r]) => Math.abs(x - cx) < r + 0.65 && Math.hypot(x - cx, z - cz) < r + 0.65,
          )
  let x = p.x,
    z = p.z
  for (const a of [1.81, -1.81, 2.52, -2.52, 1.05, -1.05, 3.14, 0, 0.5, -0.5]) {
    const angle = heading + a * side
    const tx = p.x + Math.sin(angle) * 2
    const tz = p.z + Math.cos(angle) * 2
    if (clear(tx, tz)) {
      x = tx
      z = tz
      break
    }
  }
  if (p.playroom) {
    if (p.activity === 'catch' || p.activity === 'quiet') {
      x = -p.x
      z = p.z
      b.angle = -p.angle
    } else if (['book', 'box', 'craft'].includes(p.activity)) {
      x = 1.21
      z = p.z
      b.angle = -0.26
    } else if (p.activity === 'blocks') {
      x = -1.05
      z = p.z
    }
  }
  const f = dt ? 1 - Math.exp(-dt * 7.5) : 1
  const nx = b.x + (x - b.x) * f,
    nz = b.z + (z - b.z) * f
  const snap = !dt || !clear(nx, nz) || Math.hypot(nx - p.x, nz - p.z) < 1.17
  b.speed = snap ? 0 : Math.min(7, Math.hypot(nx - b.x, nz - b.z) / dt)
  b.x = snap ? x : nx
  b.z = snap ? z : nz
}

export function readInput(data) {
  if (!Number.isFinite(data?.dx) || !Number.isFinite(data.dz)) return
  const factor = Math.max(1, Math.hypot(data.dx, data.dz))
  return {
    dx: data.dx / factor,
    dz: data.dz / factor,
    turn: Number.isFinite(data.turn) ? Math.min(1, Math.max(-1, data.turn)) : 0,
    yaw: Number.isFinite(data.yaw) ? data.yaw % (2 * Math.PI) : 0,
    kind: typeof data.kind === 'string' ? data.kind : undefined,
    choice: Number.isInteger(data.choice) ? data.choice : undefined,
    trail: Number.isInteger(data.trail) && trails[data.trail] ? data.trail : undefined,
    character: characters.includes(data.character) ? data.character : undefined,
    hatStyle: hats.includes(data.hatStyle) ? data.hatStyle : undefined,
    accessory: accessories.includes(data.accessory) ? data.accessory : undefined,
    nickname: typeof data.nickname === 'string' ? nickname(data.nickname) : undefined,
    food: typeof data.food === 'string' && Object.hasOwn(foods, data.food) ? data.food : undefined,
    hat: typeof data.hat === 'boolean' ? data.hat : undefined,
    action: typeof data.action === 'string' && Object.hasOwn(cooldowns, data.action) ? data.action : '',
  }
}

export class Game {
  players = new Map()
  games = {}
  gatherings = new Gatherings()
  // Keep the gallery for this visit, even after a walk. A new player who
  // reuses a departed player's slot gets a fresh wall.
  gallery = new WeakMap()
  villagers = friends.map(([name, x, z]) => ({ name, x, z, speed: 0, angle: 0, scared: false, happy: 0 }))
  events = []
  time = 0

  addPlayer(reserved = []) {
    if (this.players.size >= limit) return
    let id = 1
    while (this.players.has(id) || reserved.includes(id)) id++
    if (id > limit) return
    const clock = daylight(this.time)
    const player = {
      id,
      // Give a late joiner enough time to see the opening before the first bell.
      schoolFrom: schoolDate(this.time).day + Number(clock.night || clock.seconds < 20),
      // Leave space for both plushies in each pair.
      x: [0, -4.2, 4.2][(id - 1) % 3],
      z: [4, 7, 1][Math.floor((id - 1) / 3)],
      yaw: 0,
      y: 0,
      vy: 0,
      speed: 0,
      angle: 0,
      character: characters[0],
      displayName: defaultName(id),
      hatStyle: hats[0],
      accessory: accessories[0],
      playroom: false,
      stink: 0,
      hat: false,
      inside: false,
      activity: '',
      dx: 0,
      dz: 0,
      until: {},
    }
    player.twin = { x: player.x, z: player.z, happy: 0 }
    follow(player, 0)
    this.players.set(id, player)
    return player
  }

  removePlayer(id) {
    this.gatherings.leave(this, id)
    this.players.delete(id)
  }

  leaveCottage(player) {
    this.gatherings.leave(this, player.id, true)
    // Leave the playroom score and indoor activity timers in the cottage.
    if (player.visit === undefined && player.toys?.gallery) this.gallery.set(player, player.toys.gallery)
    delete player.visit
    delete player.visitKind
    delete player.visitDay
    delete player.camp
    delete player.toys
    delete player.thinking
    delete player.idea
    delete player.ballAt
    delete player.passes
    delete player.finish
    for (const key of Object.keys(player.until)) {
      if (
        Object.hasOwn(twinActions, key) ||
        Object.hasOwn(playActions, key) ||
        !Object.hasOwn(cooldowns, key)
      )
        delete player.until[key]
    }
  }

  outside(p, door = { x: 0, z: 4, angle: 0 }) {
    if (p.inside) this.leaveCottage(p)
    delete p.trip
    delete p.stars
    delete p.outing
    relocate(p, door.x, door.z, false)
    p.inside = false
    p.yaw = p.angle = door.angle
    follow(p, 0)
  }

  slingshot(player) {
    this.gatherings.cancel(player.id)
    if (player.inside) this.leaveCottage(player)
    launch(player, this.time)
    follow(player, 0)
  }

  input(id, data, canAdvance = true) {
    const player = this.players.get(id)
    const input = readInput(data)
    if (!player || !input || player.sling || player.classroom?.until) return
    const { dx, dz } = input
    let { action } = input
    if (input.character) player.character = input.character
    if (input.nickname !== undefined) player.displayName = input.nickname || defaultName(id)
    if (input.hatStyle) player.hatStyle = input.hatStyle
    if (input.accessory) player.accessory = input.accessory
    if (input.hat !== undefined) player.hat = input.hat
    player.yaw = input.yaw
    player.turn = input.turn
    player.dx = dx
    player.dz = dz
    if (!action) return
    const oldX = player.x,
      oldZ = player.z,
      oldRoom = player.playroom,
      wasInside = player.inside
    if (player.classroom && action !== 'yard' && action !== 'goSchool') return
    if (player.trip && !['village', 'jump', 'hat'].includes(action)) return
    if (socialActions.includes(action)) return this.gatherings.handle(this, player, input)
    if (['goSchool', 'classRun', 'remote', 'holiday'].includes(action)) this.gatherings.cancel(id)
    if (action === 'work') return markWork(player, input.kind, this.time)
    if (action === 'skipSchool') {
      if (schoolStatus(player, this.time).canSkip) this.slingshot(player)
      return
    }
    if (action === 'breakfast') {
      const school = schoolStatus(player, this.time)
      if (!input.food || !school.due || school.canSkip || Object.hasOwn(foods, player.activity)) return
      // The shortcut seats the twins at their own table for the usual meal.
      if (player.visit !== undefined) this.leaveCottage(player)
      relocate(player, 2.24, 2.85, false)
      action = 'use'
    }
    if (action === 'use' || action === 'home') {
      action = useHome(player, action === 'home', this.time, cooldowns[action], input.food)
      if (!action) return
      if (action === 'exit') {
        this.leaveCottage(player)
      }
    } else {
      // A menu pauses local time. Debounce a double tap, but let players
      // switch toys immediately even when no simulation tick has elapsed.
      const switching = action === 'explore' && input.kind !== player.outing?.kind
      if (!switching && player.until[action] > this.time) return
      if (action === 'classRun') return runInClass(player, input.kind, this.time)
      if (action === 'volunteer') {
        if (!atSchool(player) || (player.care !== undefined && player.care < 3)) return
        player.care = 0
        player.attended = schoolDate(this.time).day
        relocate(player, familyX, 2.25, false)
      } else if (action === 'den') {
        relocate(player, familyX, 2.25, false)
      } else if (action === 'endCamp') {
        if (!player.camp) return
        delete player.camp
        relocate(player, familyX, 2.25, false)
      } else if (action === 'camp') {
        if (this.gatherings.parties.has(id)) return
        if (
          input.kind &&
          (!guests.includes(input.kind) || player.visit !== undefined || input.kind === player.character)
        )
          return
        player.camp = { day: schoolDate(this.time).day, guest: input.kind }
        relocate(player, familyX, 2.25, false)
      } else if (familyGames.includes(action)) {
        relocate(player, familyX - 0.98, 2.6, false)
        player.activity = action
        player.finish = this.time + (action === 'disco' ? 8 : 5)
      } else if (action === 'room') {
        if (!player.inside || !Number.isInteger(input.choice) || !rooms[input.choice]) return
        const [name, , x, z] = rooms[input.choice]
        relocate(player, x, z, name === 'Playroom')
        player.until.room = this.time + cooldowns.room
      } else if (action === 'calendar') {
        const date = schoolStatus(player, this.time)
        const target = nextDay(date.day, input.kind)
        if (!canAdvance || this.players.size !== 1 || date.due || !target) return
        this.time = target * cycle
        this.outside(player)
      } else if (['visit', 'playdate', 'sleepover', 'porch'].includes(action)) {
        const door = friendDoors[input.choice]
        if (!door) return
        const date = calendar(this.time)
        if (action !== 'porch' && action !== 'visit' && !date.free) return
        if (action === 'porch') this.outside(player, door)
        else {
          if (player.inside && player.visit !== input.choice) this.leaveCottage(player)
          player.visit = input.choice
          player.visitKind = action
          player.visitDay = date.day
          relocate(player, 0, action === 'playdate' ? 2.4 : 2.85, action === 'playdate')
          this.villagers[input.choice].home = true
        }
      } else if (action === 'party') {
        if (!['playdate', 'sleepover'].includes(player.visitKind) || !calendar(this.time).free) return
        relocate(player, 0, 0.7, true)
        player.activity = 'party'
        player.finish = this.time + 8
      } else if (action === 'bedtime' || action === 'lightsOut') {
        if (!player.inside || (action === 'bedtime' ? player.visitKind !== 'sleepover' : !player.camp)) return
        const date = schoolStatus(player, this.time)
        if (canAdvance && this.players.size === 1 && !date.due && !daylight(this.time).night)
          this.time = date.day * cycle + dayLength + 5
        relocate(player, familyX, -2.95, false)
        player.activity = 'sleep'
        player.finish = (schoolDate(this.time).day + 1) * cycle
      } else if (action === 'holiday') {
        if (!calendar(this.time).halfTerm || !countries.includes(input.kind)) return
        const x = [0, 3.9, -3.9][(id - 1) % 3]
        const z = [1, -0.95, 3.1][Math.floor((id - 1) / 3)]
        this.outside(player, { x, z, angle: 0 })
        player.trip = input.kind
        player.stars = 0
        player.twin.x = x - 2
        follow(player, 0)
      } else if (action === 'village' && player.trip) {
        this.outside(player)
      } else if (action === 'yard' || action === 'goSchool') {
        if (action === 'yard' && !player.classroom) return
        if (player.inside) this.leaveCottage(player)
        goToSchool(player)
      } else if (action === 'remote' || action === 'homeDay') {
        if (action === 'homeDay' && !calendar(this.time).free) return
        if (player.visit !== undefined || this.gatherings.parties.has(id)) this.leaveCottage(player)
        relocate(player, 0, action === 'remote' ? 2.4 : 2.85, action === 'remote')
      } else if (action === 'explore') {
        if (!startOuting(player, input.kind, this.time)) return
        player.until.explore = this.time + cooldowns.explore
      } else if (action === 'trail' || action === 'village') {
        if (player.inside) return
        if (action === 'trail') {
          if (input.trail === undefined) return
          const { ux, uz } = trails[input.trail]
          Object.assign(player, { x: ux * 19.5, z: uz * 19.5, angle: Math.atan2(ux, uz) })
        } else if (outside(player)) {
          Object.assign(player, { x: 0, z: 4, angle: 0 })
        } else return
        Object.assign(player, { dx: 0, dz: 0, turn: 0, y: 0, vy: 0, speed: 0, activity: '' })
        player.until[action] = this.time + cooldowns[action]
      } else if (Object.hasOwn(twinActions, action) || Object.hasOwn(playActions, action)) {
        const result = Object.hasOwn(playActions, action)
          ? playWith(player, action, input.choice, this.time)
          : visitTwin(player, action, this.time, player.twin)
        if (!result) return
        player.until[action] = this.time + cooldowns[action]
        action = result
      } else player.until[action] = this.time + cooldowns[action]
    }
    if (!['explore', 'hat', 'hello'].includes(action)) delete player.outing
    if (['door', 'exit'].includes(action)) player.yaw = player.angle
    if (action === 'trail') player.yaw = player.angle + Math.PI
    if (action === 'village') player.yaw = 0
    if (action === 'jump') {
      player.activity = ''
      if (player.y === 0) player.vy = 6.6
    } else if (action === 'hat') {
      player.hat = !player.hat
    } else if (action === 'stink') {
      player.stink = 100
      player.activity = ''
    } else if (action === 'poop') {
      player.activity = ''
    } else if (action === 'fart') {
      player.stink = Math.max(0, player.stink - 55)
      player.activity = ''
      if (!player.inside)
        for (const friend of this.villagers) {
          if (!friend.home && distance(friend, player) < 11) friend.happy = 3
        }
    }
    if (player.visit === undefined && player.inside && !player.toys?.gallery && this.gallery.has(player)) {
      player.toys ??= {}
      player.toys.gallery = this.gallery.get(player)
    }
    if (oldX !== player.x || oldZ !== player.z || oldRoom !== player.playroom || wasInside !== player.inside)
      follow(player, 0)
    if (['train', 'whistle', 'stop', 'stack', 'tumble'].includes(action))
      this.gatherings.syncToys(this, player)
    const { x, y, z, angle } = player
    const event = { id, action, x, y, z, angle, inside: player.inside, trip: player.trip }
    if (action === 'explore') event.kind = input.kind
    if (['den', 'camp', 'endCamp', 'lightsOut', 'volunteer', ...familyGames].includes(action))
      player.until[action] = this.time + cooldowns[action]
    if (lookAfter(player, action)) event.care = player.care
    this.events.push(event)
  }

  tick(dt = step) {
    const before = this.time
    this.time += dt
    const clock = daylight(this.time)
    const date = calendar(this.time)
    const bell = !daylight(before).night && clock.night
    this.gatherings.update(this, date.day)
    for (const p of this.players.values()) {
      if (
        (p.trip && !date.halfTerm) ||
        (p.visitKind === 'sleepover' && p.visitDay !== date.day) ||
        (p.visitKind === 'playdate' && !date.free)
      ) {
        this.outside(p, friendDoors[p.visit])
        this.events.push({ id: p.id, action: 'return', x: p.x, y: 0, z: p.z, angle: p.angle })
      }
      if (p.camp && p.camp.day !== date.day) delete p.camp
      if (bell && schoolStatus(p, before).due) this.slingshot(p)
      if (p.sling) {
        fly(p, this.time)
        follow(p, 0)
        continue
      }
      if (p.classroom) {
        if (p.classroom.until <= this.time || (p.classroom.mode === 'rush' && !isFriday(this.time))) {
          goToSchool(p)
          follow(p, 0)
          this.events.push({ id: p.id, action: 'goSchool', x: p.x, y: 0, z: p.z })
        } else moveInClass(p, this.time, dt)
        continue
      }
      if (p.outing) {
        const { kind } = p.outing
        updateOuting(p, this.time)
        if (!p.outing && ['apples', 'pancakes', 'berries'].includes(kind))
          p.breakfast = schoolDate(this.time).day
      }
      if (p.trip) walkOnHoliday(p, dt)
      else if (p.inside) {
        if (p.dx || p.dz || (p.finish && this.time + 0.0005 >= p.finish)) {
          if (Object.hasOwn(foods, p.activity)) p.breakfast = schoolDate(this.time).day
          p.activity = ''
          delete p.finish
        }
        moveInside(p, dt)
      } else move(p, p.dx * 5, p.dz * 5, dt, 0.72)
      if (p.turn && !p.dx && !p.dz && !p.activity) p.angle = (p.angle + p.turn * 2.35 * dt) % (2 * Math.PI)
      p.vy -= 19 * dt
      p.y = Math.max(0, p.y + p.vy * dt)
      if (!p.y) p.vy = 0
      follow(p, dt)
      const group = this.gatherings.parties.get(p.id)
      if (group && !p.activity) {
        // Leave the welcome spot clear for a real player beside us.
        const crowd = group.ids.some((id) => {
          const other = this.players.get(id)
          return p !== other && other.playroom === p.playroom && distance(other, p.twin) < 1.4
        })
        if (crowd && openFloor(p.x, p.z - 1.74, p.playroom)) Object.assign(p.twin, { x: p.x, z: p.z - 1.74 })
      }
    }

    updateGames(this.games, [...this.players.values()], this.time, dt)
    const players = [...this.players.values()]
    const street = players.filter((p) => !p.inside && !p.classroom && !p.sling && !p.trip)
    this.villagers.forEach((v, i) => {
      v.happy = Math.max(0, v.happy - dt)
      const door = friendDoors[i]
      if (clock.night || clock.seconds <= 14 || players.some((p) => p.visit === i)) {
        v.scared = false
        v.happy = 0
        if (v.home || distance(v, door) < 0.25 || clock.night) {
          Object.assign(v, door, { home: true, speed: 0 })
          return
        }
        // Walk via the gap in the first ring of cottages.
        const [gx, gz] = neighbours[i].waypoint
        if (Math.hypot(v.x - gx, v.z - gz) < 0.25) v.onPath = true
        const dx = (v.onPath ? door.x : gx) - v.x
        const dz = (v.onPath ? door.z : gz) - v.z
        const rate = 2.5 / Math.max(0.5, Math.hypot(dx, dz))
        move(v, dx * rate, dz * rate, dt, 0.65)
        return
      }
      if (v.home) Object.assign(v, door, { home: false })
      delete v.onPath
      const wasScared = v.scared
      const nearest = street.sort((a, b) => distance(a, v) - distance(b, v))[0]
      const threat = street.find((p) => p.stink >= smelly && distance(p, v) < (wasScared ? 10 : 6))
      v.scared = !!threat
      if (wasScared && !threat) v.happy = 3
      const t = this.time * 0.46 + i * 6.9
      let tx = friends[i][1] + Math.sin(t) * 1.06
      let tz = friends[i][2] + Math.sin(t * 0.81) * 1.3
      if (threat) {
        tx = v.x + (v.x - threat.x || 0.1)
        tz = v.z + (v.z - threat.z || 0.1)
      } else if (v.happy && nearest) {
        tx = nearest.x + 2.6 * Math.sin(i * 1.257)
        tz = nearest.z - 2.6 * Math.cos(i * 1.257)
      }
      let dx = tx - v.x,
        dz = tz - v.z
      for (const other of [...street, ...this.villagers]) {
        if (other === v || other.home) continue
        const d = distance(v, other)
        if (d < 1.55 && d > 0) {
          const force = ((1.55 - d) * 4) / d
          dx += (v.x - other.x) * force
          dz += (v.z - other.z) * force
        }
      }
      const rate = (threat ? 3.45 : v.happy ? 2.6 : 1.05) / Math.max(1, Math.hypot(dx, dz))
      move(v, dx * rate, dz * rate, dt, 0.65)
      if (!threat && nearest && (v.speed < 1.08 || v.happy)) {
        v.angle = Math.atan2(nearest.x - v.x, nearest.z - v.z)
      }
    })
  }

  frame() {
    return {
      time: this.time,
      games: this.games,
      social: this.gatherings.snapshot(),
      players: [...this.players.values()],
      villagers: this.villagers,
      events: this.events.splice(0),
    }
  }
}

// Everyone can see cottage signs. Only invited players can see a shared
// interior. A school portrait never includes another activity's game state.
export function privateFrame(frame, viewer) {
  const me = frame.players.find((p) => p.id === viewer)
  const mode = me?.classroom?.mode
  const social = frame.social?.[viewer]
  const party = social?.party
  const pupils =
    me && atSchool(me) && !me.sling && !me.classroom?.until
      ? frame.players
          .filter((p) => p !== me && atSchool(p) && !p.sling && !p.classroom?.until)
          .map(({ id, character, displayName, hat, hatStyle, accessory, classroom }) => ({
            id,
            character,
            displayName,
            hat,
            hatStyle,
            accessory,
            mode: classroom?.mode,
          }))
      : undefined
  return {
    ...frame,
    social,
    pupils,
    games: mode ? { [mode]: frame.games[mode] } : undefined,
    players: frame.players.map((p) => {
      if (p === me) return p
      if (party?.ids.includes(p.id)) return guestView(p)
      if (
        p.inside ||
        me?.inside ||
        p.trip !== me?.trip ||
        !!p.classroom !== !!me?.classroom ||
        p.classroom?.mode !== mode
      )
        return { id: p.id, inside: p.inside || !!p.classroom || !!p.trip, displayName: p.displayName }
      return p
    }),
    events: frame.events.filter(
      (e) =>
        e.id === viewer ||
        (!e.personal &&
          ((!me?.inside && !e.inside && e.trip === me?.trip) ||
            (party?.ids.includes(e.id) &&
              ['fart', 'poop', 'stink'].includes(e.action) &&
              frame.players.find((p) => p.id === e.id)?.playroom === me.playroom))),
    ),
  }
}
