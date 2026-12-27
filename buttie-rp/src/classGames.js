import { newcomers } from './family.js'
import { schoolDate, isFriday, calendar, cycle } from './daylight.js'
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
  mail: {
    name: 'Class post',
    icon: 'heart',
    goal: 'Deliver 3 cards',
    help: 'Run to the plush with a pink heart to deliver a card!',
  },
  race: {
    name: 'Ribbon race',
    icon: 'flag',
    goal: 'Run 3 lengths',
    help: 'Cross the gold ribbon, then turn around. How fast can you go?',
  },
  bubbles: {
    name: 'Bubble pop',
    icon: 'bubbles',
    goal: 'Pop 3 bubbles',
    help: 'Chase the floating bubbles! Help your class pop as many as you can.',
  },
  rush: {
    name: 'Rainbow Rush',
    icon: 'rainbow',
    goal: 'Reach 3 shapes',
    help: 'Run to the glowing shape with the whole class!',
  },
}
export const headStart = 1.35
export const danceDistance = 1.5
export const classmates = ['Zip', 'William', 'Ferrandina', 'Snorlax', ...newcomers]

// When no one is chasing, the plushies run looping paths around the rug.
export function runner(i, time) {
  const t = time * (0.63 + (i % 4) * 0.075) + i * 2.1
  const w = 3.8 + 0.46 * i
  return {
    x: w * Math.sin(t),
    z: (i >= 4 ? 4.7 : 2) + 2.48 * Math.cos(t * 1.5 + i),
    angle: Math.atan2(w * Math.cos(t), -3.72 * Math.sin(t * 1.5 + i)),
  }
}

export function runInClass(p, mode = 'tag', time) {
  if (!atSchool(p) || !Object.hasOwn(games, mode)) return
  if (mode === 'rush' && !isFriday(time)) return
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
  c.x = Math.min(8.18, Math.max(-8.18, x + p.dx * dt * 5.6))
  c.z = Math.min(7.45, Math.max(-1.56, z + p.dz * dt * 5.6))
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

// Positive IDs are players, negative IDs are the plush classmates.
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
  if (room.it > 0 && (!it || time - Math.max(room.moved ?? 0, room.since) > 6)) {
    const index = Math.floor(time / 6) % bots.length
    pass(-1 - (bots[index].rest ? (index + 1) % bots.length : index))
  }
  const ready = !room.from || time - room.since >= headStart
  bots.forEach((bot, i) => {
    if (!bot.rest && room.it !== -1 - i) runTo(bot, runner(i, time), 3.65 * dt)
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
  const hit = bots.findIndex((bot) => !bot.rest && distance(it.classroom, bot) < 1.32)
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
    if (bot.rest) return
    if (i >= 4) return runTo(bot, runner(i, time), dt * 2.7)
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
      if (bot.rest) return
      const swing = phase * Math.PI + (i * Math.PI) / 2
      bot.x = (i < 4 ? (i - 1.5) * 2.84 : (i - 6) * 3.25) + 0.58 * Math.sin(swing)
      bot.z = (i < 4 ? 0.2 : 6.43) + 0.7 * Math.cos(swing * 0.5)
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

// Each pad has a distinct shape so the race can be played without colour cues.
export const pads = [
  { name: 'Pink heart', x: -3.72, z: -0.02, color: 0xff508f, shape: 'cheek', size: 12 },
  { name: 'Blue square', x: 3.72, z: -0.02, color: 0x318af8, shape: 'panel', size: 1.06 },
  { name: 'Gold star', x: -3.72, z: 4.12, color: 0xffb610, shape: 'star', size: 1.54 },
  { name: 'Green triangle', x: 3.72, z: 4.12, color: 0x13ba78, shape: 'pennant', size: 1.35 },
]
const pattern = [0, 3, 1, 2, 3, 0, 2, 1]
const roundTime = 5
function rush(room, pupils, time, dt) {
  const round = Math.floor((time - room.start) / roundTime)
  room.target = pattern[round % pattern.length]
  room.next = room.start + (round + 1) * roundTime
  const pad = pads[room.target]
  // The plushies make a cheering semicircle, leaving the target clear.
  room.bots.forEach((bot, i) => {
    if (bot.rest) return
    if (i >= 4) return runTo(bot, runner(i, time), dt * 3.1)
    const a = i * 0.96 + 0.15
    const x = pad.x - Math.sign(pad.x) * 2.1 * Math.sin(a)
    const z = pad.z + 1.48 * Math.cos(a)
    runTo(bot, { x, z }, dt * (2.65 + 0.26 * i))
    if (distance(bot, { x, z }) < 0.1) bot.angle = Math.atan2(pad.x - x, pad.z - z)
  })
  for (const p of pupils) {
    const c = p.classroom
    if (p.speed && c.round !== round && distance(c, pad) < 1.45) {
      c.round = round
      score(p, time)
    }
  }
  room.round = round
}

const first = ['Angry Rainbow', 'Bear', 'Bao Bun']
const breakOrder = [...first, ...classmates.filter((name) => !first.includes(name))].map((name) =>
  classmates.indexOf(name),
)

// The break belongs to the school morning, never to the start of a game.
// Seven school days per fortnight, with weekends and half-term off.
export function morningBreak(time) {
  const { day, free } = calendar(time)
  if (free || time - day * cycle >= 45) return
  const turn = Math.floor(day / 14) * 7 + (day % 14) - (day % 14 >= 7 ? 2 : 0)
  const child = breakOrder[turn % breakOrder.length]
  return { child, reason: turn % 2 ? 'Threw a paper plane' : 'Late for school' }
}

function takeRoll(room, time) {
  const away = morningBreak(time)
  room.bots.forEach((bot, i) => {
    if (i === away?.child) {
      if (room.it === -1 - i) room.it = 0
      bot.rest = away.reason
    } else if (bot.rest) {
      delete bot.rest
      Object.assign(bot, runner(i, time))
    }
  })
}

function mail(room, pupils, time, dt) {
  room.bots.forEach((bot, i) => {
    if (bot.rest) return
    const a = (i / room.bots.length) * Math.PI * 2 + 0.21 * (time - room.start)
    runTo(bot, { x: 6.62 * Math.sin(a), z: 3 + 3.46 * Math.cos(a) }, dt * 3.32)
  })
  for (const p of pupils) {
    const c = p.classroom
    c.recipient ??= 4
    if (room.bots[c.recipient].rest) c.recipient = (c.recipient + 1) % room.bots.length
    if (p.speed && distance(c, room.bots[c.recipient]) < 1.46) {
      score(p, time)
      c.recipient = (c.recipient + 4) % room.bots.length
      if (room.bots[c.recipient].rest) c.recipient = (c.recipient + 1) % room.bots.length
    }
  }
}
export const finishX = 6.7
export const raceSide = (score) => (score % 2 ? -1 : 1)

function race(room, pupils, time, dt) {
  room.bots.forEach((bot, i) => {
    if (bot.rest) return
    bot.side ??= 1
    const lane = -1.05 + i
    runTo(bot, { x: bot.side * finishX, z: lane }, (3.5 + (i % 5) * 0.41) * dt)
    if (bot.x * bot.side >= finishX - 0.01) bot.side *= -1
  })
  for (const p of pupils) {
    const c = p.classroom
    if (!p.speed || c.finish !== undefined) continue
    c.started ??= time
    if (c.x * raceSide(c.score) < finishX) continue
    score(p, time)
    if (c.score === 3) c.finish = time - c.started
  }
}

// The room clock drives both the visible bubbles and their hit tests.
// Pop times are shared so two players can't claim the same bubble.
export const bubbleCount = 6
export const bubbleDelay = 2.4
export function bubbleAt(i, elapsed) {
  const phase = (i * Math.PI) / 3 + elapsed * (0.46 + 0.04 * (i % 3))
  return { x: 6.5 * Math.sin(phase), z: 2.98 + 3.75 * Math.cos(phase * 2 + i * 0.7) }
}
function bubbles(room, pupils, time, dt) {
  room.ready ??= Array(bubbleCount).fill(0)
  room.total ??= 0
  const spots = room.ready.map((_, i) => bubbleAt(i, time - room.start))
  for (const p of pupils) {
    if (!p.speed) continue
    const hit = spots.findIndex((spot, i) => time >= room.ready[i] && distance(p.classroom, spot) < 1.28)
    if (hit < 0) continue
    room.ready[hit] = time + bubbleDelay
    room.total++
    score(p, time)
  }
  room.bots.forEach((bot, i) => {
    if (bot.rest) return
    const index = i % bubbleCount
    const target = i < bubbleCount && time >= room.ready[index] ? spots[index] : runner(i, time)
    runTo(bot, target, 2.25 * dt)
  })
}

const play = { tag, hunt, dance, rush, mail, race, bubbles }
export function updateGames(rooms, players, time, dt) {
  for (const mode of Object.keys(games)) {
    const pupils = players.filter((p) => p.classroom?.mode === mode)
    if (!pupils.length) {
      delete rooms[mode]
      continue
    }
    const room = (rooms[mode] ??= {
      start: time,
      bots: classmates.map((_, i) => runner(i, time)),
    })
    // Continue games saved before the class grew.
    while (room.bots.length < classmates.length) room.bots.push(runner(room.bots.length, time))
    takeRoll(room, time)
    play[mode](room, pupils, time, dt)
    for (const p of pupils) {
      const c = p.classroom
      if (c.score >= 3 && (mode !== 'hunt' || room.total >= 12)) c.won = true
    }
  }
}
