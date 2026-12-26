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
export const doors = homes.map(([x, z, r]) => {
  const angle = Math.atan2(-x, -z)
  return { x: x + Math.sin(angle) * (r + 1.55), z: z + Math.cos(angle) * (r + 1.55), angle }
})

export const furniture = [
  { action: 'sleep', label: 'Take a nap', x: -5.32, z: -3.69, w: 3.26, d: 4.08, y: 1.75, duration: 4 },
  { action: 'flush', label: 'Use toilet', x: 2.05, z: -4.68, w: 1.55, d: 2.15, y: 0.83, duration: 1.85 },
  { action: 'wash', label: 'Bubble bath', x: 5.68, z: -4.53, w: 3.8, d: 2.15, y: 0.69, duration: 3.2 },
  { action: 'sit', label: 'Sit on sofa', x: -5.15, z: 1.27, w: 4.07, d: 1.84, y: 0.72, duration: 5 },
  { action: 'taco', label: 'Eat a taco', x: 4.84, z: 3.93, w: 3.55, d: 1.54, duration: 1.4 },
]
const obstacles = [
  ...furniture,
  { x: -2.92, z: -5.1, w: 1.28, d: 1.3 }, // nightstand
  { x: -5.18, z: 4.34, w: 2.45, d: 1.04 }, // coffee table
  { x: 5.51, z: 0.86, w: 4.9, d: 1.36 }, // kitchen
  { x: 0, z: -4.08, w: 0.21, d: 3.84 },

  ...[-1, 1].map((side) => ({ x: side * 5.45, z: 0, w: 5.1, d: 0.24 })),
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
export function interaction(p) {
  if (!p.inside) {
    const door = doors[p.id - 1]
    return Math.hypot(p.x - door.x, p.z - door.z) < 2.05 ? enter : null
  }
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
  return nearest
}

export function useHome(p, shortcut, time, cooldown) {
  const door = doors[p.id - 1]
  const target = shortcut ? (p.inside ? exit : { action: 'door' }) : interaction(p)
  if (!target) return
  // Debounce repeated taps on the same target, never a newly available prompt.
  const { action } = target
  if (p.until[action] > time) return
  if (action === 'enter' || action === 'door' || action === 'exit') {
    p.inside = action === 'enter'
    const spawn = p.inside ? { x: 0, z: 2.85, angle: 0 } : door
    Object.assign(p, spawn, { speed: 0, dx: 0, dz: 0, y: 0, vy: 0, activity: '' })
  } else {
    if (p.activity) return
    p.activity = action
    p.finish = time + target.duration
    p.angle = 0
    p.vy = p.y = 0
    if (action === 'taco') p.stink = Math.min(100, p.stink + 35)
    if (action === 'wash' || action === 'flush') p.stink = 0
  }
  p.until[action] = time + cooldown
  return action
}

// Resolve each axis separately so the plush slides around a piece of furniture.
export function moveInside(p, dt) {
  const x = p.x,
    z = p.z
  for (const axis of ['x', 'z']) {
    const delta = p['d' + axis] * 4.3 * dt
    if (!delta) continue
    const previous = p[axis]
    const bound = axis === 'x' ? 7.26 : 5.32
    p[axis] = clamp(p[axis] + delta, -bound, bound)
    if (obstacles.some((item) => edgeDistance(p, item) < 0.59)) p[axis] = previous
  }
  p.speed = Math.hypot(p.x - x, p.z - z) / dt
  if (p.dx || p.dz) p.angle = Math.atan2(p.dx, p.dz)
}
