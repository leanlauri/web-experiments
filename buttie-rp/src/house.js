import { twinName, familyX, inDen } from './family.js'
import { stories, stations, playPrompt, playWith, playActions } from './play.js'
import { outdoorPrompt } from './outdoors.js'
import { daylight } from './daylight.js'

// Home coordinates are private to each player. Both modes use these same door,
// furniture and interaction positions. The client never chooses whose door opens.
export const homes = [
  [0, -12.7, 2.1, 0xf29a39],
  [-8, -8, 2.28, 0xff5555],
  [9, -6, 2.45, 0xe94e67],
  [13, 3, 1.94, 0xa581ed],
  [6.9, 11.6, 2.15, 0xff7048],
  [-7, 11, 2.4, 0xff84ac],
  [-13, 2, 1.95, 0x54b8d5],
  [0, 14.8, 1.9, 0x77c867],
]
// The four extra cottages have permanent owners, independent of player numbers.
export const neighbours = [
  { name: 'Zip', house: [11.7, -14, 2, 0xffab29], waypoint: [4.1, -8] },
  { name: 'Snorlax', house: [-7, -15.6, 2.1, 0x429dd9], waypoint: [-3.6, -8] },
  { name: 'William', house: [-17, -2.62, 2, 0x42c8a9], waypoint: [-8, -1.5] },
  { name: 'Ferrandina', house: [-5.15, 17.92, 2, 0xff659c], waypoint: [-2.4, 8] },
]
function porch([x, z, r]) {
  const angle = Math.atan2(-x, -z)
  return { x: x + Math.sin(angle) * (r + 1.55), z: z + Math.cos(angle) * (r + 1.55), angle }
}
export const doors = homes.map(porch)
export const friendDoors = neighbours.map(({ house }) => porch(house))

export const foods = { taco: 'Taco', pancakes: 'Pancakes', berry: 'Strawberry', cupcake: 'Cupcake' }
export const flight = 0.92
export const catchX = 2.45
export const furniture = [
  { action: 'sleep', label: 'Take a nap', x: -5.32, z: -3.69, w: 3.26, d: 4.08, y: 1.75, duration: 4 },
  { action: 'flush', label: 'Use toilet', x: 2.05, z: -4.68, w: 1.55, d: 2.15, y: 0.83, duration: 1.85 },
  { action: 'wash', label: 'Bubble bath', x: 5.68, z: -4.53, w: 3.8, d: 2.15, y: 0.69, duration: 3.2 },
  { action: 'sit', label: 'Sit on sofa', x: -5.15, z: 1.27, w: 4.07, d: 1.84, y: 0.72, duration: 5 },
  { action: 'food', label: 'Choose food', x: 4.84, z: 4.18, w: 3.55, d: 1.54, duration: 1.4 },
]
export const beds = [furniture[0], ...[-1, 1].map((s) => ({ ...furniture[0], x: s * 15.46 }))]
export const sink = {
  action: 'brush',
  label: 'Brush teeth',
  x: 9.29,
  z: -5.16,
  w: 2.41,
  d: 1.55,
  duration: 4,
}
export const library = {
  action: 'read',
  label: 'Read a story',
  x: -14.9,
  z: 1.03,
  w: 4.45,
  d: 1.53,
  duration: 7,
}
export const piano = {
  action: 'piano',
  label: 'Play the piano',
  x: 15.03,
  z: 1.39,
  w: 4.36,
  d: 2.16,
  duration: 4,
}
furniture.push(...beds.slice(1), sink, library, piano)
export const rooms = [
  ['Bedroom', 'moon', -2.94, -2.62],
  ['Bathroom', 'duck', 9.29, -3.39],
  ['Living room', 'heart', -3.23, 3.01],
  ['Kitchen', 'taco', 2.24, 2.85],
  ['Moon bedroom', 'moon', -13.11, -2.92],
  ['Star bedroom', 'star', 13.11, -2.92],
  ['Library', 'book', -14.9, 3.01],
  ['Music room', 'music', 15.03, 3.55],
  ['Playroom', 'blocks', 0, 2.4],
  ['Family room', 'party', familyX, 2.25],
]
export function bedFor(p) {
  return beds.find((b) => Math.abs(p.x - b.x) < 4) ?? beds[0]
}
const obstacles = [
  ...furniture,
  { x: 18.08, z: -2.05, w: 0.26, d: 8.1 },
  { x: -2.92, z: -5.1, w: 1.28, d: 1.3 }, // nightstand
  { x: -5.18, z: 4.34, w: 2.45, d: 1.04 }, // coffee table
  { x: 5.51, z: 0.86, w: 4.9, d: 1.36 }, // kitchen
  { x: 0, z: -4.08, w: 0.21, d: 3.84 },

  ...[-1, 1].flatMap((side) => [
    { x: side * 6.95, z: 0, w: 8.1, d: 0.24 },
    { x: side * 15.8, z: 0, w: 4.4, d: 0.24 },
    { x: side * 11, z: -4.3, w: 0.24, d: 3.4 },
  ]),
]
const exit = { action: 'exit', label: 'Go outside' }
const enter = { action: 'enter', label: 'Enter home' }
const clamp = (v, min, max) => Math.max(min, Math.min(v, max))
function edgeDistance(p, item) {
  return Math.hypot(
    Math.max(0, Math.abs(p.x - item.x) - item.w / 2),
    Math.max(0, Math.abs(p.z - item.z) - item.d / 2),
  )
}
const twinPrompt = (p) => ({ action: 'twin', label: 'Meet ' + twinName(p.character) })
export function interaction(p, twin, time = 0) {
  if (!p.inside) {
    const door = doors[p.id - 1]
    if (Math.hypot(p.x - door.x, p.z - door.z) < 2.05) return enter
    const choice = friendDoors.findIndex((d) => Math.hypot(p.x - d.x, p.z - d.z) < 2.05)
    if (choice >= 0) return { action: 'knock', choice, label: 'Visit ' + neighbours[choice].name }
    const forest = outdoorPrompt(p)
    if (forest) return forest
    if (twin && Math.hypot(p.x - twin.x, p.z - twin.z) < 3.6) return twinPrompt(p)
    return null
  }
  if (p.playroom) {
    if (p.activity === 'quiet') return { action: 'finish', label: 'Get up' }
    if (p.activity === 'catch')
      return time >= p.ballAt ? { action: 'pass', label: 'Pass back · ' + p.passes } : null
    if (Math.abs(p.x) < 1.9 && p.z > 3.32) return { action: 'back', label: 'Back to house' }
    const label = playPrompt(p)
    if (label) return { action: 'next', label }
    const station = stations.find((item) => edgeDistance(p, item) <= 1.45)
    return station || twinPrompt(p)
  }
  if (p.activity === 'sleep') return { action: 'wake', label: 'Wake up' }
  if (inDen(p)) return { action: 'family', label: p.camp ? 'Sleepover' : 'Family fun' }
  if (p.activity) return null
  if (Math.abs(p.x) < 1.05 && p.z < 0.24 && p.z > -2.25) return { action: 'playroom', label: 'Playroom' }
  if (Math.abs(p.x) < 1.9 && p.z > 4.75) return exit
  let nearest = null,
    range = 1.94
  for (const item of furniture) {
    const distance = edgeDistance(p, item)
    if (distance < range) {
      nearest = item
      range = distance
    }
  }
  // At bedtime the open floor also offers a shortcut. Nearby furniture keeps its own prompt.
  if (!nearest || nearest.action === 'sleep') {
    const clock = daylight(time)
    if (clock.night) return { ...(nearest ?? beds[0]), label: 'Sleep until morning', until: clock.next }
  }
  return nearest
}

export function relocate(p, x, z, playroom) {
  Object.assign(p, {
    inside: true,
    playroom,
    x,
    z,
    y: 0,
    vy: 0,
    angle: 0,
    dx: 0,
    dz: 0,
    speed: 0,
    finish: 0,
    activity: '',
  })
}

export function visitTwin(p, action, time, twin) {
  if (action === 'playroom' && p.inside) {
    if (p.playroom) relocate(p, 0, 1.05, false)
    else relocate(p, 0, 2.4, true)
    return p.playroom ? 'playroom' : 'back'
  }
  if (!p.playroom && (p.inside || Math.hypot(p.x - twin.x, p.z - twin.z) > 5)) return
  if (action === 'hello') {
    twin.happy = 3
    return action
  }
  if (action === 'quiet' || action === 'catch') {
    relocate(p, action === 'catch' ? -catchX : -0.91, 0.65, true)
    p.activity = action
    if (action === 'catch') {
      p.angle = 0.76
      p.passes = 0
      p.ballAt = time + flight
    }
    return action
  }
  if (action === 'pass' && p.activity === 'catch' && time >= p.ballAt) {
    p.passes++
    p.ballAt = time + 2 * flight
    return action
  }
  if (action === 'finish' && p.playroom) {
    p.activity = ''
    return action
  }
}

export function useHome(p, shortcut, time, cooldown, choice) {
  const door = friendDoors[p.visit] ?? doors[p.id - 1]
  const target = shortcut ? (p.inside ? exit : { action: 'door' }) : interaction(p, undefined, time)
  if (!target) return
  // Debounce repeated taps on the same target, never a newly available prompt.
  if (choice && target.action !== 'food') return
  const action = target.action === 'food' ? choice || 'taco' : target.action
  if (action === 'knock' || action === 'family') return
  if (action === 'twin' || action === 'cupboard' || action === 'school' || action === 'explore') return
  if (Object.hasOwn(playActions, action)) {
    if (p.until[action] > time) return
    const event = playWith(p, action, undefined, time)
    if (event) p.until[action] = time + playActions[action]
    return event
  }
  if (action === 'playroom' || action === 'back') return visitTwin(p, 'playroom', time)
  if (action === 'finish' || action === 'pass') return visitTwin(p, action, time)
  if (p.until[action] > time) return
  if (action === 'wake') {
    delete p.until.sleep
    p.activity = ''
    delete p.finish
  } else if (action === 'enter' || action === 'door' || action === 'exit') {
    p.playroom = false
    p.inside = action === 'enter'
    const spawn = p.inside ? { x: 0, z: 2.85, angle: 0 } : door
    Object.assign(p, spawn, { speed: 0, dx: 0, dz: 0, y: 0, vy: 0, activity: '' })
  } else {
    if (p.activity) return
    p.activity = action
    p.finish = target.until ?? time + target.duration
    if (action === 'sleep' && target.until) {
      // The bedtime shortcut leaves the player beside the bed on waking.
      const bed = target
      Object.assign(p, {
        x: bed.x - Math.sign(bed.x) * (bed.w / 2 + 0.68),
        z: bed.z + 0.35,
        dx: 0,
        dz: 0,
        speed: 0,
      })
    }
    p.angle = 0
    p.vy = p.y = 0
    if (action === 'read') p.libraryPage = ((p.libraryPage ?? -1) + 1) % stories.length
    if (action === 'wash' || action === 'flush') p.stink = 0
  }
  p.until[action] = time + cooldown
  return action
}

const cottageBounds = { x: [-17.26, 27.26], z: [-5.32, 6.72] }
const playBounds = { x: [-5.95, 5.95], z: [-4.12, 4.12] }
export function openFloor(x, z, playroom) {
  const limits = playroom ? playBounds : cottageBounds
  return (
    x >= limits.x[0] &&
    x <= limits.x[1] &&
    z >= limits.z[0] &&
    z <= limits.z[1] &&
    !(playroom ? stations : obstacles).some((item) => edgeDistance({ x, z }, item) < 0.59)
  )
}

// Resolve each axis separately so the plush slides around a piece of furniture.
export function moveInside(p, dt) {
  const x = p.x,
    z = p.z
  for (const axis of ['x', 'z']) {
    const delta = p['d' + axis] * 4.3 * dt
    if (!delta) continue
    const previous = p[axis]
    const bounds = p.playroom ? playBounds : cottageBounds
    p[axis] = clamp(previous + delta, ...bounds[axis])
    if (!openFloor(p.x, p.z, p.playroom)) p[axis] = previous
  }
  p.speed = Math.hypot(p.x - x, p.z - z) / dt
  if (p.dx || p.dz) p.angle = Math.atan2(p.dx, p.dz)
}
