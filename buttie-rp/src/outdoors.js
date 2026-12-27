import { trails, trees, outside, atSchool, markers, worldPoint } from './trails.js'

// The menu and the room use the same list. Positions and props always come from
// the room's copy of the map, never from a player's choice of coordinates.
const activities = {
  ducks: ['Feed the ducks', 'duck', 'Quack! Peas for both duckies!', 5],
  pads: ['Hop on lily pads', 'pond', 'Hop from lily to lily!', 7],
  splash: ['Splash the water', 'pond', 'Splish, splash!', 3.6],
  bridge: ['Dance on the bridge', 'jump', 'Tip-tap, tip-tap!', 5],
  apples: ['Open the basket', 'apple', 'Crunch! An apple each!', 4],
  pancakes: ['Share pancakes', 'pancakes', 'Extra syrup for Butko!', 4],
  juice: ['Pour berry juice', 'cup', 'Cheers, Butko!', 4],
  blanket: ['Rest on the blanket', 'moon', 'So cosy! Move to get up.'],
  bounce: ['Bounce on all four', 'jump', 'Boing! A rainbow of mushrooms!', 7.2],
  redCap: ['Play red mushroom', 'mushroom', 'Red sings Do!', 2.6],
  orangeCap: ['Play orange mushroom', 'mushroom', 'Orange sings Mi!', 2.6],
  purpleCap: ['Play purple mushroom', 'mushroom', 'Purple sings Sol!', 2.6],
  pinkCap: ['Play pink mushroom', 'mushroom', 'Pink sings La!', 2.6],
  swing: ['Ride the swing', 'swing', 'Wheeee! Move to hop off.'],
  petals: ['Shake the blossom tree', 'blossom', 'It’s raining pink petals!', 5],
  garland: ['Make flower crowns', 'crown', 'Matching flower crowns!', 8],
  ring: ['Ring the school bell', 'bell', 'Ding dong! Time for class!', 4],
  water: ['Water the window boxes', 'blossom', 'The daisies are growing!', 4],
  clock: ['Read the clock', 'sun', 'The small hand says ten. Five past ten!', 5],
  sign: ['Read the trail sign', 'trees', '', 4],
  leaves: ['Shake the tree', 'trees', 'Catch the falling leaves!', 4.5],
  berries: ['Pick berries', 'berry', 'A juicy berry for each of us!', 4],
  flowers: ['Grow wildflowers', 'blossom', 'Our very own little garden!', 8],
  butterflies: ['Call butterflies', 'butterfly', 'They’re dancing with us!', 6],
  clover: ['Find lucky clover', 'heart', 'Four leaves for good luck!', 4.5],
  toadstool: ['Hop on toadstools', 'mushroom', 'Tiny mushrooms, big bounces!', 5],
  lights: ['Gather fireflies', 'star', 'A twinkly little sky!', 6],
}
export function activity(kind) {
  const [label, icon, message, duration] = activities[kind]
  return { label, icon, message, duration }
}

export const notes = ['redCap', 'orangeCap', 'purpleCap', 'pinkCap']
const clearings = [
  ['ducks', 'pads', 'splash', 'bridge'],
  ['apples', 'pancakes', 'juice', 'blanket'],
  ['bounce', ...notes],
  ['swing', 'petals', 'garland'],
  ['ring', 'water', 'clock'],
]
const trailSigns = trails.flatMap((trail, i) =>
  markers.map(([x, z]) => ({ trail: i, position: worldPoint(trail, x, z) })),
)
function near(p, [x, z], r) {
  return Math.hypot(p.x - x, p.z - z) < r
}
export function surroundings(p) {
  if (p.inside) return
  const sign = trailSigns.find((s) => near(p, s.position, 3.93))
  if (!sign && !outside(p)) return
  const trail = trails.findIndex((t) => Math.hypot(p.x - t.x, p.z - t.z) < 6.65)
  let tree = -1,
    nearest = 3.8
  trees.forEach(([x, z], i) => {
    const distance = Math.hypot(p.x - x, p.z - z)
    if (distance < nearest) {
      nearest = distance
      tree = i
    }
  })
  const place = trails[trail]?.name || 'Forest trail'
  const here = clearings[trail]?.slice() || []
  if (sign) here.push('sign')
  if (tree >= 0) here.push('leaves')
  const nature = ['butterflies', 'flowers', 'berries', 'toadstool', 'clover', 'lights']
  return { place, trail, tree, sign, here, nature }
}

export function outdoorPrompt(p) {
  if (atSchool(p)) return { action: 'school', label: 'Enter Forest School' }
  const area = surroundings(p)
  if (!area) return
  const label = [
    'Play at the pond',
    'Have a picnic',
    'Play on mushrooms',
    'Play in the glade',
    'Schoolyard fun',
  ][area.trail]
  return {
    action: 'explore',
    label: label || (area.sign ? 'Explore the trail' : area.tree >= 0 ? 'Play by the tree' : 'Forest fun'),
  }
}

export function startOuting(p, kind, time) {
  const area = surroundings(p)
  if (!area || !(area.here.includes(kind) || area.nature.includes(kind))) return false
  const { trail, tree, sign } = area
  const local = clearings[trail]?.includes(kind)
  const outing = { kind, start: time }
  let angle = p.yaw
  if (local || kind === 'sign') {
    const i = local ? trail : sign.trail
    const route = trails[i]
    angle = Math.atan2(-route.ux, -route.uz)
    outing.trail = i
    // Put the pair on a walkable spot beside the toy. Floating and bouncing
    // poses are derived from the shared clock, leaving collisions on the ground.
    if (local) {
      const [x, z] = worldPoint(route, ...(kind === 'swing' ? [1.05, -1.3] : trail === 4 ? [0, 1.3] : [0, 0]))
      Object.assign(p, { x, z })
    }
  } else if (kind === 'leaves') {
    outing.tree = tree
    const [x, z] = trees[tree]
    angle = Math.atan2(p.x - x, p.z - z)
  }
  outing.angle = angle
  Object.assign(p, { outing, angle, yaw: angle, dx: 0, dz: 0, turn: 0, speed: 0, y: 0, vy: 0 })
  return true
}

export function updateOuting(p, time) {
  const { kind, start } = p.outing
  const { duration } = activity(kind)
  if (p.inside || p.dx || p.dz || (duration && time - start >= duration)) delete p.outing
}
