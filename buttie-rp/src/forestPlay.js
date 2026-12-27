import * as T from 'three'
import { pieces, ball } from './toys.js'
import { activity, notes } from './outdoors.js'
import { mushrooms, trees } from './trails.js'

const tau = Math.PI * 2
const { lerp, clamp, smoothstep } = T.MathUtils
const dyes = [0xf84a64, 0xff963a, 0xb276ee, 0xff82b4]
const treats = ['apples', 'juice', 'pancakes', 'berries']
const onPond = ['ducks', 'pads', 'splash', 'bridge']
const bySchool = ['clock', 'ring', 'water']
const hop = (u) => 4 * u * (1 - u)

export function swingAngle(time) {
  return Math.sin(time * 1.76) * 0.63
}

// Each action is staged in the clearing's own coordinate system. Everyone
// gets the same start time, so a late arrival also sees riders on the seat.
export function forestPose(p, time, twin) {
  const { kind, start, angle } = p.outing
  const side = twin ? 1 : -1
  const age = time - start
  const t = Math.max(0, age - (twin ? 0.12 : 0))
  let dx = side * 0.91,
    dz = 0,
    y = 0,
    scale = 0.86,
    turn = -side * 0.15,
    lean = 0
  if (kind === 'swing') {
    const a = swingAngle(time)
    dx = side * 0.46
    dz = -Math.sin(a) * 3.83
    y = 4.67 - 3.83 * Math.cos(a)
    scale = 0.51
    lean = a * 0.56
  } else if (kind === 'blanket') {
    y = 0.42
    dz = 0.79
    lean = -1.24
  } else if (onPond.includes(kind)) {
    scale = 0.63
    dx = side * 0.65
    y = 0.06
    if (kind === 'pads') {
      const u = t * 1.12,
        n = Math.floor(u),
        f = u - n
      function pad(step) {
        if (!step) return [dx, 0]
        const a = 0.4 + (((step - 1) * 2 + (twin ? 4 : 0)) * tau) / 6
        return [side * 3.45 + 1.85 * Math.sin(a), 1.85 * Math.cos(a)]
      }
      const from = pad(n),
        to = pad(n + 1)
      dx = lerp(from[0], to[0], f)
      dz = lerp(from[1], to[1], f)
      y += hop(f) * 1.69
      scale = 0.49
    } else if (kind === 'bridge') {
      y += 0.71 * hop((t * 1.74) % 1)
      turn = t * 4.5
      dz = Math.sin(t * 3) * 0.91
    } else {
      turn = side * 1.1
      lean = 0.21 * Math.sin(t * 6)
    }
  } else if (notes.includes(kind) || kind === 'bounce') {
    const u = t * 1.25,
      n = Math.floor(u),
      f = u - n
    const cap = (i) => {
      if (i === 0) return [side * 0.71, 0, 0]
      const choice = kind === 'bounce' ? (i - 1 + (twin ? 2 : 0)) % 4 : notes.indexOf(kind)
      const [x, z, r] = mushrooms[choice]
      return [x + side * r * 0.84, z, r * 6.28]
    }
    const a = cap(n),
      b = cap(n + 1)
    dx = lerp(a[0], b[0], f)
    dz = lerp(a[1], b[1], f)
    y = lerp(a[2], b[2], f) + hop(f) * 1.89
    scale = 0.54
    turn += tau * smoothstep(f, 0.12, 0.92)
  } else if (kind === 'toadstool') {
    scale = 0.67
    dx = side * 1.09
    y = 0.82 * smoothstep(t, 0, 0.3) + hop((t * 1.5) % 1) * 1.48
  } else if (kind === 'sign' || bySchool.includes(kind)) {
    turn = side * Math.PI
  } else if (kind === 'flowers' || kind === 'clover') {
    lean = Math.max(0, Math.sin(t * 4)) * 0.33
  } else if (treats.includes(kind)) {
    lean = Math.sin(t * 5) * 0.13
  } else if (kind !== 'garland') {
    y = 0.37 * hop((t * 1.4) % 1)
    turn += side * 0.39 * Math.sin(t * 3)
  }
  const sin = Math.sin(angle),
    cos = Math.cos(angle)
  return { x: p.x + cos * dx + sin * dz, y, z: p.z - sin * dx + cos * dz, scale, angle: angle + turn, lean }
}

export function forestShot(p, aspect) {
  const { kind } = p.outing
  // Keep the entire toy on screen even when the plush moves to the far side.
  let height = 3.24,
    aim = 1.05,
    dist = 6.9,
    width = 4.33
  if (onPond.includes(kind)) {
    height = kind === 'pads' ? 8.1 : 5.86
    aim = 0.38
    dist = kind === 'pads' ? 9.5 : 7.85
    width = kind === 'pads' ? 11.65 : 7.86
  } else if (kind === 'bounce' || notes.includes(kind)) {
    height = 7.4
    aim = 2.76
    dist = 12
    width = 12.6
  } else if (kind === 'swing') {
    height = 2.9
    aim = 1.96
    dist = 8.65
    width = 5.8
  } else if (bySchool.includes(kind)) {
    height = 3.3
    aim = kind === 'water' ? 1.54 : 2.61
    dist = kind === 'water' ? 9.5 : 12.6
    width = 9.7
  } else if (kind === 'sign') {
    height = 3.5
    aim = 1.34
    dist = 8
    width = 6.7
  } else if (kind === 'blanket' || kind === 'pancakes' || kind === 'juice' || kind === 'apples') {
    height = 5.15
    aim = 0.64
    width = 6.7
  } else if (kind === 'petals' || kind === 'leaves') {
    height = 2.16
    aim = 2.05
    dist = 8.8
    width = 6
  }
  const span = aspect * (aspect < 0.82 ? 1.226 : 0.91)
  return { height, aim, dist: Math.max(dist, width / span) }
}

const fabrics = new Map()
function mesh(parent, shape, dye, size, luminous = false) {
  const key = dye + (luminous ? 0x1000000 : 0)
  if (!fabrics.has(key))
    fabrics.set(
      key,
      luminous ? new T.MeshBasicMaterial({ color: dye }) : new T.MeshStandardMaterial({ color: dye }),
    )
  const obj = new T.Mesh(pieces[shape], fabrics.get(key))
  obj.scale.setScalar(size)
  parent.add(obj)
  return obj
}
function flower(parent, color, size) {
  const root = new T.Group()
  parent.add(root)
  for (let i = 0; i < 6; i++)
    ball(root, color, Math.cos((i * tau) / 6) * 0.135, Math.sin((i * tau) / 6) * 0.135, 0, 0.096, 0.096, 0.07)
  ball(root, 0xffd938, 0, 0, 0.055, 0.107)
  root.scale.setScalar(size)
  return root
}
function snack(parent, kind) {
  const root = new T.Group()
  parent.add(root)
  if (kind === 'juice') {
    mesh(root, 'disc', 0xff87a1, 1).scale.set(0.214, 0.51, 0.214)
    mesh(root, 'disc', 0xffe6bf, 1).scale.set(0.244, 0.071, 0.244)
    root.children[1].position.y = 0.24
    ball(root, 0x68f7dd, 0, 0.38, 0, 0.038, 0.21, 0.038)
  } else if (kind === 'pancakes') {
    for (let i = 0; i < 3; i++) {
      const disc = mesh(root, 'disc', i === 1 ? 0xc7652c : 0xffb345, 1)
      disc.position.y = (i - 1) * 0.08
      disc.scale.set(0.31, 0.084, 0.31)
    }
    ball(root, 0xffde37, 0, 0.13, 0, 0.15, 0.046, 0.11)
  } else {
    if (kind === 'apples') ball(root, 0xfb3b48, 0, 0, 0, 0.26)
    else mesh(root, 'berry', 0xff3764, 1)
    ball(root, 0x68cb49, 0.07, 0.28, 0, 0.15, 0.079, 0.083).rotation.z = 0.384
  }
  return root
}

// Build only the props used by active players. The Sculta geometry and
// materials are shared; a finished effect has no GPU resources of its own.
function makeProps(p) {
  const { kind, angle, tree } = p.outing
  const root = new T.Group()
  root.position.set(p.x, 0, p.z)
  root.rotation.y = angle
  const moves = []
  const each = (count, build) => {
    for (let i = 0; i < count; i++) moves.push(build(i, i % 2 ? 1 : -1))
  }
  if (treats.includes(kind))
    each(2, (i, s) => {
      const food = snack(root, kind)
      const source = {
        apples: [-1.65, 1.1, -1],
        pancakes: [s * 1.9, 0.59, 1],
        juice: [1.78, 1.38, -1.34],
        berries: [s * 1.95, 0.24, 0],
      }[kind]
      return (t) => {
        const f = clamp((t - i * 0.14) / 1.44, 0, 1)
        const bite = clamp((t - 1.64) / 1.83, 0, 1)
        food.position.set(
          lerp(source[0], s * 0.82, f),
          lerp(source[1], 0.78, f) + hop(f) * 1.34 + 0.096 * Math.sin(10 * t),
          lerp(source[2], 0.6, f),
        )
        food.rotation.z = 0.29 * s * Math.sin(6 * t)
        food.scale.setScalar(1 - Math.floor(bite * 4) * 0.25)
      }
    })
  if (kind === 'butterflies')
    each(7, (i) => {
      const bug = new T.Group()
      root.add(bug)
      ball(bug, 0x5d3546, 0, 0, 0, 0.04, 0.17, 0.048)
      const wings = [-1, 1].map((s) => {
        const wing = mesh(bug, 'butterflyWing', dyes[i % 4], 1.53)
        wing.scale.x *= s
        return wing
      })
      return (t) => {
        const a = (i * tau) / 7 + t * 1.34
        const r = 2.01 + (1 - smoothstep(t, 0, 1.3)) * 3
        bug.position.set(Math.sin(a) * r, 1.76 + Math.sin(a * 3 + t) * 0.74, Math.cos(a) * r * 0.67)
        bug.rotation.z = 0.51 * Math.sin(t + i)
        for (const wing of wings)
          wing.rotation.y = Math.sign(wing.scale.x) * (0.77 + 0.67 * Math.sin(t * 18 + i))
      }
    })
  if (kind === 'toadstool')
    each(2, (_, s) => {
      const mushroom = new T.Group()
      root.add(mushroom)
      mushroom.position.x = s * 1.09
      ball(mushroom, 0xfff2d2, 0, 0.32, 0, 0.23, 0.42, 0.23)
      ball(mushroom, 0xff455d, 0, 0.56, 0, 0.77, 0.28, 0.71)
      for (let j = 0; j < 7; j++)
        ball(mushroom, 0xfff1cc, Math.sin(j) * 0.56, 0.72, Math.cos(j) * 0.56, 0.096, 0.067, 0.096)
      return (t) => (mushroom.scale.y = smoothstep(t, 0, 0.3))
    })
  if (kind === 'garland' || kind === 'flowers' || kind === 'water')
    each(kind === 'garland' ? 18 : 12, (i, s) => {
      const crown = kind === 'garland',
        window = kind === 'water'
      const a = (Math.floor(i / 2) * tau) / (crown ? 9 : 6)
      const group = new T.Group()
      root.add(group)
      const bloom = flower(group, [0xff74b0, 0xfffcdd, 0xffaa44, 0xc291ff][i % 4], crown ? 0.65 : 1)
      if (!crown) {
        ball(group, 0x4ab14d, 0, 0.31, 0, 0.034, 0.36, 0.034)
        bloom.position.y = 0.73
        ball(group, 0x63d64e, 0.108, 0.35, 0, 0.157, 0.062, 0.062).rotation.z = 0.56
      }
      if (crown) group.position.set(s * 0.91 + 0.56 * Math.sin(a), 1.45, 0.36 * Math.cos(a))
      else if (window) group.position.set(s * (1.97 + Math.floor(i / 2) * 0.325), 1.23, -2.88)
      else group.position.set(s * (0.6 + Math.floor(i / 2) * 0.44), 0, 1.36 * Math.cos(a * 0.6))
      return (t) => {
        const f = smoothstep(t, i * 0.075, i * 0.075 + 0.81)
        group.scale.setScalar(f)
        group.rotation.z = 0.16 * Math.sin(i + 3 * t)
        if (crown) group.position.y = 1.47 + 0.12 * Math.cos(a) + 2 * (1 - f)
      }
    })
  if (kind === 'clover')
    each(2, (_, s) => {
      const lucky = new T.Group()
      root.add(lucky)
      for (let i = 0; i < 4; i++) {
        const leaf = mesh(lucky, 'cheek', 0x69ed57, 4.7)
        leaf.position.set(Math.sin((i * Math.PI) / 2) * 0.28, Math.cos((i * Math.PI) / 2) * 0.28, 0)
        leaf.rotation.z = (-i * Math.PI) / 2
      }
      ball(lucky, 0xffdb2d, 0, 0, 0, 0.123)
      return (t) => {
        lucky.position.set(s * 0.96, 0.26 + smoothstep(t, 0.24, 1.7) * 1.97, 0.38)
        lucky.rotation.z = t * 1.3
        lucky.scale.setScalar(smoothstep(t, 0, 1.28))
      }
    })
  if (kind === 'ducks' || kind === 'splash' || kind === 'water')
    each(24, (i, s) => {
      const pea = kind === 'ducks'
      const drop = mesh(root, pea ? 'bead' : 'waterDrop', pea ? 0xbded36 : 0x74eaff, pea ? 0.089 : 0.24)
      return (t) => {
        const f = (t * 0.76 + i * 0.279) % 1
        let x = lerp(0.72, 2.52, f),
          y = 1.02 * (1 - f) + hop(f) * (1.12 + (i % 4) * 0.2),
          z = ((i % 5) - 2) * 0.18
        if (kind === 'splash') {
          x = 2.45 + Math.sin(i) * f * 1.79
          y = 0.08 + hop(f) * (1.4 + (i % 5) * 0.32)
          z += Math.cos(i) * f * 1.91
        } else if (kind === 'water') {
          x = 2.8 + Math.sin(i) * 0.76
          y = 3.1 - f * 1.87
          z = -2.76
        }
        drop.position.set(s * x, y, z)
        drop.rotation.z = pea ? 0 : s * (f - 0.5)
      }
    })
  if (['leaves', 'petals', 'lights', 'ring', 'bounce', ...notes].includes(kind)) {
    const leaf = kind === 'leaves',
      petal = kind === 'petals'
    const reach = leaf ? Math.hypot(p.x - trees[tree][0], p.z - trees[tree][1]) : 0
    each(leaf || petal ? 44 : 22, (i, s) => {
      const palette = leaf
        ? [0xa0e333, 0xffb336, 0xff653f, 0x61bb56]
        : petal
          ? [0xff74a6, 0xff9ec6, 0xfff0ec]
          : [0xffdb45, 0xfffda4, 0x80eaff]
      const gem = mesh(
        root,
        leaf ? 'forestLeaf' : petal ? 'cheek' : 'star',
        palette[i % palette.length],
        1,
        !leaf && !petal,
      )
      return (t) => {
        const f = (t * (leaf || petal ? 0.39 : 0.63) + i * 0.279) % 1
        const a = i * 2.39 + t * 0.87
        if (leaf || petal) {
          gem.position.set(
            Math.cos(i) * 3.45 + Math.sin(a * 1.74),
            5.25 * (1 - f),
            -reach + Math.sin(i * 17) * 2.12,
          )
          gem.rotation.y = t * 3 + i
        } else if (kind === 'ring')
          gem.position.set(s * (0.54 + f * 2.34), 6.74 + Math.cos(i) * f * 1.2, -4.07)
        else if (kind === 'lights') gem.position.set(Math.sin(a) * 2.13, 0.68 + f * 2.64, Math.cos(a) * 1.8)
        else {
          const [x, z, r] = mushrooms[kind === 'bounce' ? i % 4 : notes.indexOf(kind)]
          gem.position.set(x + Math.cos(a) * r * 2.81, r * 5.1 + f * 2.44, z + Math.sin(a) * r * 2.71)
        }
        gem.rotation.z = i + t * 2
        gem.scale.setScalar(
          Math.sin(Math.PI * f) * (leaf ? 0.51 : petal ? 3.29 : kind === 'lights' ? 0.17 : 0.35),
        )
      }
    })
  }
  const { duration } = activity(kind)
  return {
    root,
    start: p.outing.start,
    kind,
    update(t) {
      root.scale.setScalar(duration ? clamp((duration - t) * 4, 0, 1) : 1)
      for (const move of moves) move(t)
    },
  }
}

export function outdoorEffects(scene) {
  const active = new Map()
  function update(players, time) {
    for (const [id, fx] of active) {
      if (players.some((p) => p.id === id && p.outing?.start === fx.start && p.outing.kind === fx.kind))
        continue
      fx.root.removeFromParent()
      active.delete(id)
    }
    for (const p of players) {
      if (!p.outing) continue
      if (!active.has(p.id)) {
        const fx = makeProps(p)
        scene.add(fx.root)
        active.set(p.id, fx)
      }
      active.get(p.id).update(time - p.outing.start)
    }
  }
  return update
}
