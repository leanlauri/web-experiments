import { bagX, familyGames, sleepingBags } from './family.js'
import { bedFor, openFloor } from './house.js'
import { trainAngle } from './play.js'

// Slots run from left to right. The visiting plush has the middle sleeping bag.
export function groupPose(p, slot, time) {
  const side = slot - 2
  const pose = (x, y, z, scale, angle = 0) => ({ x, y, z, scale, angle })
  if (sleepingBags(p)) return pose(bagX(slot), 0.87, -3.93, 0.77)
  if (familyGames.includes(p.activity)) {
    const beat = time * 6 + slot * 0.82
    const dance = p.activity === 'disco'
    return pose(
      bagX(slot) + (dance ? 0.22 * Math.sin(beat) : 0),
      0.19 + (dance ? 0.63 : 0.085) * Math.abs(Math.sin(beat)),
      slot === 2 ? 1.46 : 2.73,
      0.79,
      dance ? 0.66 * Math.sin(beat) : -0.085 * side,
    )
  }
  if (p.playroom) {
    if (p.activity === 'train') {
      const a = trainAngle(p.toys, time) - [3, 1, 0, 2, 4][slot] * 0.731
      return pose(4.68 + 1.38 * Math.sin(a), 0.51, 2.27 + 0.987 * Math.cos(a), 0.33, 0.72 * Math.cos(a))
    }
    if (p.activity === 'tent')
      return pose(-4.62 + side * 0.494, 0.46, slot % 2 ? -1.31 : -1.84, 0.32, -side * 0.12)
    if (p.activity === 'party') {
      const beat = time * 7 + slot
      return pose(
        side * 1.41 + 0.2 * Math.sin(beat),
        0.14 + 0.52 * Math.abs(Math.sin(beat)),
        slot % 2 ? 0.95 : -0.34,
        0.69,
        Math.sin(beat) * 0.84,
      )
    }
  }
}

// The second pair follows locally, derived from the same authoritative player
// and twin coordinates. No extra movement packets are needed for the siblings.
export function siblingSpots(p, yaw, host) {
  if (p.activity === 'sleep') {
    const bed = bedFor(p)
    return [-1, 1].map((s) => ({ x: bed.x + s * 0.76, z: bed.z + 1.19, y: 1.75, scale: 0.51 }))
  }
  if (p.playroom) {
    if (['quiet', 'book', 'box', 'craft', 'catch'].includes(p.activity))
      return [-1, 1].map((s) => ({ x: s * (host ? 1.32 : 0.8), z: -1.52, scale: 0.65 }))
    if (p.activity === 'blocks')
      return [
        { x: -4.67, z: 0.8, scale: 0.59 },
        { x: -2.3, z: 0.8, scale: 0.59 },
      ]
  }
  const heading = p.inside || p.trip ? 0 : yaw
  const sine = Math.sin(heading),
    cosine = Math.cos(heading)
  const centerX = (p.x + p.twin.x) / 2,
    centerZ = (p.z + p.twin.z) / 2
  const reserved = [p, p.twin]
  if (host) reserved.push(host)
  const sides = [-1, 1]
  return sides.map((s) => {
    const options = [
      [2.66, -0.16],
      [1.33, 1.86],
      [0.88, -2.36],
      [0.88, 1.67],
    ]
    for (const [dx, dz] of [
      ...options,
      [2.27, -1.57],
      [2.25, 1.57],
      [0.77, -1.57],
      [0.77, 1.57],
      [0.83, 2.63],
      [0.83, -2.61],
      [3.58, 0],
      [-2.63, -1.54],
      [-2.63, 1.54],
      [-0.83, -2.73],
      [-0.83, 2.73],
    ]) {
      const x = centerX + s * dx * cosine + dz * sine,
        z = centerZ - s * dx * sine + dz * cosine
      if (p.inside && !openFloor(x, z, p.playroom)) continue
      if (p.inside && !p.playroom && x > 2.7 && x < 6.97 && z > 1.63 && z < 4.2) continue
      if (p.trip && (Math.abs(x) > 8.62 || Math.abs(z) > 5.39)) continue
      if (reserved.some((q) => Math.hypot(q.x - x, q.z - z) < 1.37)) continue
      const position = { x, z, scale: p.playroom ? 0.63 : 0.745 }
      reserved.push(position)
      return position
    }
    return { x: p.x + s * 0.85, z: p.z + 0.67, scale: 0.57 }
  })
}
