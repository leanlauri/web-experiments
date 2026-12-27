// The room clock already travels with each snapshot. Local menus pause it with the game.
const dayLength = 80
const nightLength = 40
const cycle = dayLength + nightLength
const start = 35 // A new village has 45 seconds of daylight before the first night.

export function daylight(time) {
  // Match the worker's millisecond precision even at the exact moment of dawn.
  const elapsed = Math.round(time * 1000) / 1000
  const phase = (elapsed + start) % cycle
  const night = phase >= dayLength
  const remaining = (night ? cycle : dayLength) - phase
  // Fade through sunset and sunrise over the ten seconds around each boundary.
  const edge = Math.min(remaining, night ? phase - dayLength : phase)
  const amount = Math.min(1, 0.5 + edge * (night ? 0.1 : -0.1))
  const fade = Math.max(0, amount)
  return {
    night,
    seconds: Math.ceil(remaining),
    next: elapsed + remaining,
    darkness: fade * fade * (3 - 2 * fade),
  }
}

const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
export function schoolDate(time) {
  const day = Math.floor((Math.round(time * 1000) / 1000 + start) / cycle)
  return { day, name: days[day % 7], weekend: day % 7 >= 5 }
}
export const isFriday = (time) => schoolDate(time).day % 7 === 4
