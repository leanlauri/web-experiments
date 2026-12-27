export const challenges = {
  tellTime: { name: 'Clock club', icon: 'clock', goal: 'Read 3 clocks' },
  mix: { name: 'Paint mixer', icon: 'palette', goal: 'Mix 3 colours' },
  memory: { name: 'Memory tray', icon: 'box', goal: 'Find 3 toys' },
  maze: { name: 'Forest maze', icon: 'trees', goal: 'Find 3 stars' },
}

export const paint = {
  Red: '#ff5269',
  Yellow: '#ffdb35',
  Blue: '#38a8ff',
  White: '#ffffff',
  Orange: '#ff9432',
  Green: '#4dcd77',
  Purple: '#a367e1',
  Pink: '#ff9fc5',
  'Sky blue': '#a5e9ff',
}
const recipes = [
  ['Orange', 'Red', 'Yellow'],
  ['Green', 'Blue', 'Yellow'],
  ['Purple', 'Red', 'Blue'],
  ['Pink', 'White', 'Red'],
  ['Sky blue', 'Blue', 'White'],
]
const toys = [
  'duck',
  'train',
  'heart',
  'ball',
  'apple',
  'star',
  'cup',
  'tent',
  'moon',
  'book',
  'butterfly',
  'cupcake',
]

// Four rows, read from the top left. Reflect and rotate the paths on replay.
const woods = [
  ['P..#', '##..', '.##.', '...*'],
  ['P#..', '...#', '#.#*', '#...'],
  ['P#..', '.#.*', '...#', '..#.'],
  ['P..#', '.#.#', '#..#', '..*#'],
  ['P#.*', '...#', '#.#.', '#...'],
]
export const directions = { Left: [-1, 0, '←'], Up: [0, -1, '↑'], Down: [0, 1, '↓'], Right: [1, 0, '→'] }
export function walk(cells, pos, direction) {
  const [dx, dy] = directions[direction]
  const x = (pos % 4) + dx
  const next = pos + dx + dy * 4
  return x < 0 || x >= 4 || !cells[next] || cells[next] === '#' ? pos : next
}

export function challengeRound(id, seed, round) {
  const n = seed + round
  if (id === 'tellTime') {
    const hour = 1 + ((seed + round * 5) % 12)
    const minute = [0, 30, seed % 2 ? 15 : 45][round]
    const digital = (h, m) => h + ':' + String(m).padStart(2, '0')
    const answer = digital(hour, minute)
    return {
      hour,
      minute,
      answer,
      choices: [answer, digital((hour % 12) + 1, minute), digital(hour, (minute + 30) % 60)],
    }
  }
  if (id === 'mix') {
    const [target, ...answer] = recipes[n % recipes.length]
    return { target, answer, choices: ['Red', 'Blue', 'Yellow', 'White'] }
  }
  if (id === 'memory') {
    const at = (i) => toys[(seed + round * 3 + i * 5) % toys.length]
    const tray = Array.from({ length: 4 + round }, (_, i) => at(i))
    const answer = tray[n % tray.length]
    return { tray, answer, choices: [answer, at(7), at(8), at(9)] }
  }
  const map = woods[n % woods.length].join('')
  const cells = []
  for (let i = 0; i < 16; i++) {
    let x = i % 4,
      y = Math.floor(i / 4)
    if (n & 1) x = 3 - x
    if (n & 2) y = 3 - y
    if (n & 4) [x, y] = [y, x]
    cells[y * 4 + x] = map[i]
  }
  return { cells, start: cells.indexOf('P'), goal: cells.indexOf('*') }
}
