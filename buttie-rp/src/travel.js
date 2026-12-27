import { calendar } from './daylight.js'

export const countries = ['Finland', 'Spain']
export const snowfall = ['Barely any snow', 'Some snow', 'Lots of snow']
export const stars = [
  [-6, -2.7],
  [-4.3, 3.4],
  [0, -2.4],
  [4.3, 3.4],
  [6, -2.7],
]
export const allStars = (1 << stars.length) - 1
export const starCount = (p) => stars.filter((_, i) => p.stars & (1 << i)).length

// The forecast is shared for the whole day, even when a friend joins mid-trip.
export function forecast(place, time) {
  const { season, day } = calendar(time)
  if (place === 'Spain') return { weather: 'Sunny beach', prize: 'sandcastle' }
  if (season !== 'Winter') return { weather: season + ' lake', prize: 'campfire' }
  const snow = (day + 2) % 3
  return { snow, weather: snowfall[snow], prize: 'snowman' }
}

export function walkOnHoliday(p, dt) {
  const x = p.x,
    z = p.z
  p.x = Math.min(7.5, Math.max(-7.5, x + p.dx * 5 * dt))
  p.z = Math.min(4.5, Math.max(-4.5, z + p.dz * 5 * dt))
  p.speed = Math.hypot(p.x - x, p.z - z) / dt
  if (p.dx || p.dz) p.angle = Math.atan2(p.dx, p.dz)
  for (const [i, [sx, sz]] of stars.entries()) {
    if (Math.hypot(p.x - sx, p.z - sz) < 1.14) p.stars |= 1 << i
  }
}
