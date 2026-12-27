import { schoolDate, daylight } from './daylight.js'
import { atSchool, school } from './trails.js'

export const pullTime = 1.25
export const flightTime = 2.15
export const quietTime = 6
export const schoolYaw = Math.atan2(-school.ux, -school.uz)
export const classmates = ['Zip', 'William', 'Ferendina']

// The runner paths and tag checks use the same room clock on every device.
export function runner(i, time) {
  const t = time * (0.63 + i * 0.075) + i * 2.1
  const w = 3.8 + 0.46 * i
  return {
    x: w * Math.sin(t),
    z: 2 + 2.48 * Math.cos(t * 1.5 + i),
    angle: Math.atan2(w * Math.cos(t), -3.72 * Math.sin(t * 1.5 + i)),
  }
}

export function schoolStatus(p, time) {
  const date = schoolDate(time)
  const { night, seconds } = daylight(time)
  const done = p.attended === date.day
  const late = !done && p.lateDay === date.day
  const due = !date.weekend && !night && !done && !late && p.schoolFrom <= date.day
  const canSkip = due && p.breakfast === date.day
  return { ...date, done, late, due, canSkip, seconds }
}

export function markWork(p, kind, time) {
  if (!p.playroom && !atSchool(p)) return
  if (!['question', 'art', 'music'].includes(kind)) return
  p.attended = schoolDate(time).day
}

export function goToSchool(p) {
  Object.assign(p, {
    x: school.x,
    z: school.z,
    angle: schoolYaw + Math.PI,
    yaw: schoolYaw,
    dx: 0,
    dz: 0,
    turn: 0,
    vy: 0,
    speed: 0,
    y: 0,
    inside: false,
    playroom: false,
    activity: '',
  })
  delete p.outing
  delete p.classroom
  delete p.sling
}

export function runInClass(p) {
  if (!atSchool(p)) return
  // Leave the spot to each child's right free for their twin.
  const x = [-2.35, 0.8, -5.45, 3.94][(p.id - 1) % 4]
  p.classroom = { x, z: p.id <= 4 ? 3.65 : 5.3, angle: 0, tags: 0, distance: 0 }
  p.dx = p.dz = p.turn = p.speed = p.yaw = 0
  delete p.outing
}

export function moveInClass(p, time, dt) {
  const c = p.classroom
  if (c.until) return
  const day = schoolDate(time).day
  if (c.day !== day) {
    c.day = day
    c.tags = c.distance = 0
  }
  const x = c.x,
    z = c.z
  c.x = Math.min(5.68, Math.max(-5.68, x + p.dx * dt * 5.6))
  c.z = Math.min(5.45, Math.max(-1.56, z + p.dz * dt * 5.6))
  if (p.dx || p.dz) c.angle = Math.atan2(p.dx, p.dz)
  const step = Math.hypot(c.x - x, c.z - z)
  p.speed = step / dt
  if (!step) return
  c.distance += step
  for (let i = 0; i < classmates.length; i++) {
    const friend = runner(i, time)
    if (Math.hypot(friend.x - c.x, friend.z - c.z) < 1.32) c.tags |= 1 << i
  }
  if (c.tags || c.distance >= 3) p.attended = day
}

export function launch(p, time) {
  // The school express always launches from the open green. This keeps the
  // elastic clear of trees, desks and cottage ceilings, even during a nap.
  goToSchool(p)
  // Taking the ride settles the penalty, but only doing work earns a stamp.
  p.lateDay = schoolDate(time).day
  p.sling = { start: time }
  fly(p, time)
}

export function fly(p, time) {
  const age = time - p.sling.start
  const u = Math.max(0, Math.min(1, (age - pullTime) / flightTime))
  const pull = Math.min(1, Math.max(0, age / pullTime))
  const distance = u ? -3.1 + 38.1 * u : -3.1 * pull * pull
  p.x = school.ux * distance
  p.z = school.uz * distance
  p.y = 2.15 * (1 - u) + 4 * 10 * u * (1 - u)
  p.angle = schoolYaw
  if (u < 1) return
  const until = p.sling.start + pullTime + flightTime + quietTime
  goToSchool(p)
  p.classroom = { x: -0.75, z: 1.25, angle: 0, until }
}
