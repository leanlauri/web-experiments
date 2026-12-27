// Shared by the room, the terrain and the walking map. Each path threads a gap between cottages.
export const villageRadius = 17
export const worldRadius = 42
export const loopRadius = 29
export const trails = [
  ['Lily Pond', -1.125, '#42c9ee'],
  ['Picnic Meadow', 0.62, '#ff798b'],
  ['Mushroom Grove', 2.545, '#ffad38'],
  ['Blossom Glade', 3.54, '#cb89fa'],
  ['Forest School', -0.155, '#ffdb46'],
].map(([name, angle, color]) => {
  const ux = Math.cos(angle),
    uz = Math.sin(angle)
  return { name, color, ux, uz, x: 35 * ux, z: 35 * uz }
})

export const school = trails[4]
// The path ends in the schoolyard, with the door just past its centre.
export const schoolZ = -4.5
const [doorX, doorZ] = worldPoint(school, 0, schoolZ + 2.2)
export function atSchool(p) {
  return !p.inside && Math.hypot(p.x - doorX, p.z - doorZ) < 3.15
}

export function outside(p) {
  return !p.inside && Math.hypot(p.x, p.z) > villageRadius
}

export function onTrail(x, z, width) {
  if (Math.abs(Math.hypot(x, z) - loopRadius) < width) return true
  return trails.some(({ ux, uz }) => {
    const along = x * ux + z * uz
    return along >= 6 && along <= 36 && Math.abs(x * uz - z * ux) < width
  })
}

// Keep the loop, paths and clearings free of tree trunks.
export const trees = []
for (let i = 0; i < 270; i++) {
  const a = i * 2.39996,
    r = 20 + ((i * 13.79) % 20)
  const x = r * Math.cos(a),
    z = r * Math.sin(a)
  if (onTrail(x, z, 3) || trails.some((t) => Math.hypot(t.x - x, t.z - z) < 7.3)) continue
  if (trees.some(([tx, tz]) => Math.hypot(tx - x, tz - z) < 3.3)) continue
  trees.push([x, z, 0.48 + (i % 6) * 0.075])
}

// Coordinates in a clearing are relative to its centre, with +z towards the village.
export const ponds = [
  [-3.45, 0, 2.02],
  [3.45, 0, 2.02],
]
export const mushrooms = [
  [-3.6, 1.3, 0.57],
  [3.2, -0.6, 0.74],
  [-1.9, -3.6, 0.4],
  [1.75, 2.6, 0.32],
]
export const blossom = [[-2.8, -1.3, 0.92]]
export const markers = [
  [2.2, 18.5, 0.105],
  [2.2, 7.9, 0.105],
]
export function worldPoint({ x, z, ux, uz }, dx, dz) {
  return [x - uz * dx - ux * dz, z + ux * dx - uz * dz]
}
export const obstacles = [...trees]
const schoolWalls = [-2.4, -1.2, 0, 1.2, 2.4].map((dx) => [dx, schoolZ, 2.2])
for (const side of [-1, 1]) {
  schoolWalls.push([side * 3.48, schoolZ + 1.49, 0.72], [side * 3.48, schoolZ - 1.49, 0.72])
}
for (const [i, parts] of [ponds, [], mushrooms, blossom, schoolWalls].entries()) {
  for (const [dx, dz, r] of [...parts, ...markers]) obstacles.push([...worldPoint(trails[i], dx, dz), r])
}
