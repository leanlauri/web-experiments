import { challenges } from './challenges.js'
import { clubs } from './clubs.js'
import { schoolDate, calendar, daylight, isFriday } from './daylight.js'
import { atSchool, school } from './trails.js'

export const pullTime = 1.25
export const flightTime = 2.15
export const quietTime = 6
export const schoolYaw = Math.atan2(-school.ux, -school.uz)

export function schoolStatus(p, time) {
  const date = calendar(time)
  const { night, seconds } = daylight(time)
  const done = p.attended === date.day
  const late = !done && p.lateDay === date.day
  const due = !date.free && !night && !done && !late && p.schoolFrom <= date.day
  const canSkip = due && p.breakfast === date.day
  return { ...date, done, late, due, canSkip, seconds }
}

export function markWork(p, kind, time) {
  if (!p.playroom && !atSchool(p)) return
  if (
    !Object.hasOwn(clubs, kind) &&
    !Object.hasOwn(challenges, kind) &&
    !['question', 'art', 'music'].includes(kind) &&
    !(isFriday(time) && ['pairs', 'cakes'].includes(kind))
  )
    return
  p.attended = schoolDate(time).day
}

export function goToSchool(p) {
  // Stagger the pairs along the entrance so two arriving players never
  // occupy exactly the same spot in the schoolyard.
  const side = [0, -1.85, 1.85, -0.94, 0.94, -1.85, 1.85, 0][p.id - 1] ?? 0
  const forward = p.id > 5 ? 2.45 : p.id > 3 ? 1.24 : 0
  Object.assign(p, {
    x: school.x - school.uz * side + school.ux * forward,
    z: school.z + school.ux * side + school.uz * forward,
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
