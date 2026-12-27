import { schoolDate } from './daylight.js'
import { atSchool } from './trails.js'

export const games = {
  tag: {
    name: 'Class tag',
    icon: 'ball',
    goal: 'Tag 3 times',
    help: 'The red star is It. Tag a friend, then run away!',
  },
  hunt: {
    name: 'Star hunt',
    icon: 'star',
    goal: 'Find 3 of 12',
    help: 'Collect 3 stars and help the class find 12!',
  },
  dance: {
    name: 'Freeze dance',
    icon: 'music',
    goal: '3 freezes',
    help: 'Move to the music, then stop when it says Freeze!',
  },
}
export const headStart = 1.35
export const danceDistance = 1.5
export const classmates = ['Zip', 'William', 'Ferendina', 'Snorlax']

// When no one is chasing, the plushies run looping paths around the rug.
export function runner(i, time) {
  const t = time * (0.63 + i * 0.075) + i * 2.1
  const w = 3.8 + 0.46 * i
  return {
    x: w * Math.sin(t),
    z: 2 + 2.48 * Math.cos(t * 1.5 + i),
    angle: Math.atan2(w * Math.cos(t), -3.72 * Math.sin(t * 1.5 + i)),
  }
}

export function runInClass(p, mode = 'tag') {
  if (!atSchool(p) || !Object.hasOwn(games, mode)) return
  // Leave the spot to each child's right free for their twin.
  const x = [-2.35, 0.8, -5.45, 3.94][(p.id - 1) % 4]
  p.classroom = { x, z: p.id <= 4 ? 3.65 : 5.3, angle: 0, mode, score: 0, distance: 0 }
  p.dx = p.dz = p.turn = p.speed = p.yaw = 0
  delete p.outing
}

export function moveInClass(p, time, dt) {
  const c = p.classroom
  if (c.until) return
  const day = schoolDate(time).day
  if (c.day !== day) {
    c.day = day
    c.distance = 0
  }
  const x = c.x,
    z = c.z
  c.x = Math.min(5.68, Math.max(-5.68, x + p.dx * dt * 5.6))
  c.z = Math.min(5.45, Math.max(-1.56, z + p.dz * dt * 5.6))
  if (p.dx || p.dz) c.angle = Math.atan2(p.dx, p.dz)
  const step = Math.hypot(c.x - x, c.z - z)
  p.speed = step / dt
  c.distance += step
  if (step && c.distance >= 3) p.attended = day
}

function score(p, time) {
  p.classroom.score++
  p.attended = schoolDate(time).day
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.z - b.z)
}

function runTo(bot, target, step) {
  const d = distance(bot, target)
  if (!d) return
  const dx = target.x - bot.x,
    dz = target.z - bot.z
  const fraction = Math.min(1, step / d)
  bot.angle = Math.atan2(dx, dz)
  bot.x += dx * fraction
  bot.z += dz * fraction
}

// Positive IDs are players, negative IDs are the four plush classmates.
// Only one player or plush wears the red star at a time.
function tag(room, pupils, time, dt) {
  const { bots } = room
  function pass(id, from) {
    room.from = from
    room.it = id
    room.since = time
  }
  if (!room.it) pass(pupils[0].id)
  const it = pupils.find((p) => p.id === room.it)
  // Hand the star to a plush if the tagger leaves or stands still.
  if (it?.speed) room.moved = time
  if (room.it > 0 && (!it || time - Math.max(room.moved ?? 0, room.since) > 6))
    pass(-1 - (Math.floor(time / 6) % bots.length))
  const ready = !room.from || time - room.since >= headStart
  bots.forEach((bot, i) => {
    if (room.it !== -1 - i) runTo(bot, runner(i, time), 3.65 * dt)
  })
  if (!ready) return
  if (room.it < 0) {
    const bot = bots[-1 - room.it]
    const target = pupils.reduce((a, b) => (distance(bot, a.classroom) < distance(bot, b.classroom) ? a : b))
    runTo(bot, target.classroom, 3.55 * dt)
    if (distance(bot, target.classroom) < 1.18) pass(target.id, room.it)
    return
  }
  if (!it.speed) return
  const friend = pupils.find((p) => p !== it && distance(it.classroom, p.classroom) < 1.32)
  const hit = bots.findIndex((bot) => distance(it.classroom, bot) < 1.32)
  if (!friend && hit < 0) return
  score(it, time)
  pass(friend?.id ?? -1 - hit, it.id)
}

export const starSpots = Array.from({ length: 12 }, (_, i) => ({
  x: ((i % 4) - 1.5) * 3.06,
  z: Math.floor(i / 4) * 2.45 - 0.6,
}))

function hunt(room, pupils, time, dt) {
  room.ready ??= starSpots.map(() => 0)
  room.total ??= 0
  function collect(body, reach) {
    const i = starSpots.findIndex((spot, i) => time >= room.ready[i] && distance(body, spot) < reach)
    if (i < 0) return false
    room.ready[i] = time + 3.2
    room.total++
    return true
  }
  for (const p of pupils) {
    if (p.speed && collect(p.classroom, 0.97)) score(p, time)
  }
  // Each helper searches a different lane, leaving room for the children.
  room.bots.forEach((bot, i) => {
    const z = 1.85 + 2.45 * Math.sin(time * 0.75 + i * 1.6)
    runTo(bot, { x: starSpots[i].x, z }, dt * 1.95)
    collect(bot, 0.44)
  })
}

// Everyone hears the same eight half-second beats, then five quiet beats.
// Leave a reaction window at both ends of the stop for touch and network lag.
export function danceBeat(room, time) {
  const beats = Math.max(0, time - room.start) * 2
  const phase = beats % 13
  const freeze = phase >= 8
  const seconds = Math.ceil(((freeze ? 13 : 8) - phase) / 2)
  return { round: Math.floor(beats / 13), beat: Math.floor(phase), phase, freeze, seconds }
}

function dance(room, pupils, time, dt) {
  const { round, phase, freeze } = danceBeat(room, time)
  if (!freeze)
    room.bots.forEach((bot, i) => {
      const swing = phase * Math.PI + (i * Math.PI) / 2
      bot.x = (i - 1.5) * 2.84 + 0.58 * Math.sin(swing)
      bot.z = 0.2 + 0.7 * Math.cos(swing * 0.5)
      bot.angle = 0.8 * Math.sin(swing * 0.5)
    })
  for (const p of pupils) {
    const c = p.classroom
    if (c.round !== round) {
      c.round = round
      c.groove = 0
      c.moved = c.judged = false
    }
    if (!freeze) c.groove += p.speed * dt
    else if (phase > 9.5 && phase < 12 && (p.dx || p.dz)) c.moved = true
    if (phase >= 12 && !c.judged) {
      c.judged = true
      if (c.groove >= danceDistance && !c.moved) score(p, time)
    }
  }
}

const play = { tag, hunt, dance }
export function updateGames(rooms, players, time, dt) {
  for (const mode of Object.keys(games)) {
    const pupils = players.filter((p) => p.classroom?.mode === mode)
    if (!pupils.length) {
      delete rooms[mode]
      continue
    }
    const room = (rooms[mode] ??= { start: time, bots: classmates.map((_, i) => runner(i, time)) })
    play[mode](room, pupils, time, dt)
    for (const p of pupils) {
      const c = p.classroom
      if (c.score >= 3 && (mode !== 'hunt' || room.total >= 12)) c.won = true
    }
  }
}
