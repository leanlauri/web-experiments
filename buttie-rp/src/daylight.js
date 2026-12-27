// The room clock already travels with each snapshot. Local menus pause it with the game.
// One game hour of daylight passes in one real minute. Start at Monday dawn.
export const dayLength = 6 * 60
export const nightLength = 40
export const cycle = dayLength + nightLength

export function countdown(seconds) {
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
}

export function daylight(time) {
  // Match the worker's millisecond precision even at the exact moment of dawn.
  const elapsed = Math.round(time * 1000) / 1000
  const phase = elapsed % cycle
  const night = phase >= dayLength
  const remaining = (night ? cycle : dayLength) - phase
  // Fade through sunset and sunrise over the ten seconds around each boundary.
  // The new village is already sunlit. Later mornings fade in from night.
  const edge = elapsed < dayLength ? remaining : Math.min(remaining, night ? phase - dayLength : phase)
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
  const day = Math.floor(Math.round(time * 1000) / (1000 * cycle))
  return { day, name: days[day % 7], weekend: day % 7 >= 5 }
}
export const isFriday = (time) => schoolDate(time).day % 7 === 4

// Two weeks per season. The second Wednesday through Sunday is half-term.
export const seasons = ['Spring', 'Summer', 'Autumn', 'Winter']
export function calendar(time) {
  const date = schoolDate(time)
  const halfTerm = date.day % 14 >= 9
  const season = seasons[Math.floor(date.day / 14) % seasons.length]
  return { ...date, halfTerm, season, free: halfTerm || date.weekend }
}

export function nextDay(day, kind) {
  if (kind === 'tomorrow') return day + 1
  if (kind === 'weekend') return day + ((11 - (day % 7)) % 7) + 1
  const season = seasons.indexOf(kind)
  if (season < 0) return
  const year = seasons.length * 14
  return day + ((season * 14 + 8 + year - (day % year)) % year) + 1
}
