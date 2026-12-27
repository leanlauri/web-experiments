import * as T from 'three'
import { roomBuilder } from './interior.js'
import { pieces } from './toys.js'
import { forecast, stars, allStars } from './travel.js'

const white = 0xfffcf4,
  red = 0xf34859,
  gold = 0xffcc34,
  wood = 0x9e5437,
  ink = 0x422c45

// Reuse the playhouse's Sculta pieces for the holiday dioramas.
function lakeside(put, snow, weather) {
  const winter = snow !== undefined
  const ground = winter
    ? [0x93af92, 0xb0ccce, 0xe7f7ff][snow]
    : weather === 'Autumn lake'
      ? 0xf4b654
      : 0x91ce61
  put('cushion', ground, 0, -0.5, 0, 20, 1, 13)
  for (let i = 0; i < 26; i++) {
    const x = 9.2 * Math.sin(i * 2.4),
      z = 5.7 * Math.cos(i * 1.72)
    const r = winter ? [0.48, 1.58, 2.4][snow] : 0.48
    put('bead', winter ? white : 0xffe6a2, x, 0, z, r, 0.04, r * 0.68)
  }
  for (let i = 0; i < 23; i++) {
    const x = i < 13 ? (i - 6) * 2.65 : (i % 2 ? 1 : -1) * (9.5 + 0.7 * Math.sin(i))
    const z = i < 13 ? -9 + Math.sin(i) : (i - 18) * 1.24
    const h = 2.8 + 1.5 * Math.cos(i * 4.8)
    put('bead', winter ? 0xcbe5f6 : 0x6dad50, x, 0, z, 2.6, 0.64, 2.4)
    put('disc', wood, x, 0.95, z, 0.22, 1.95, 0.22)
    for (let j = 0; j < 3; j++) {
      const w = 3.65 - j * 0.65
      const y = 1.15 + h * (0.21 + j * 0.31)
      put('partyCone', [0x236e64, 0x38936e, 0x5ca86c][j], x, y, z, w, h * 0.92, w)
      if (snow > 0)
        put(
          'partyCone',
          white,
          x,
          y + 0.32,
          z,
          w * (snow === 2 ? 0.98 : 0.72),
          h * 0.87,
          w * (snow === 2 ? 0.98 : 0.72),
        )
    }
  }
  // Red lakeside cottage with lit, cross-paned windows.
  put('panel', 0xc33c42, -3, 1.18, -6.8, 4.7, 2.4, 2.9)
  put('schoolGable', red, -3, 2.36, -6.8, 4.7, 1.53, 2.9)
  put('panel', wood, -1.7, 3.54, -6.9, 0.5, 1.4, 0.52)
  put('schoolDoor', wood, -3, 0, -5.3, 1.15, 1.97, 0.18)
  put('bead', gold, -2.64, 0.85, -5.17, 0.1)
  for (const s of [-1, 1]) {
    const x = -3 + s * 1.24
    put('panel', winter ? white : 0x493856, x, 3.21, -6.8, 3.28, 0.3, 3.6, 0, 0, -s * 0.57)
    put('panel', white, x, 1.33, -5.3, 1.11, 1.12, 0.21)
    for (const dx of [-0.235, 0.235])
      for (const dy of [-0.235, 0.235]) put('panel', gold, x + dx, 1.33 + dy, -5.18, 0.39, 0.39, 0.06)
  }
  put('disc', white, 3, -0.01, -5.1, 3.7, 0.09, 2.3)
  put('disc', winter ? 0x8ddafd : 0x199acb, 3, 0, -5.1, 3.56, 0.1, 2.14)
  for (let i = 0; i < 8; i++)
    put('bead', 0xc1faff, 3 + 2 * Math.sin(i), 0.05, -5 + Math.cos(i * 3), 0.45, 0.015, 0.08)
}

function beach(put) {
  put('cushion', 0xffd681, 0, -0.54, 0.19, 21, 1.08, 13)
  for (let i = 0; i < 40; i++) {
    const x = (i - 20) * 0.8,
      z = -5.7 + 0.45 * Math.sin(i * 0.7)
    put('bead', 0xbaf9f8, x, -0.24, z, 1.26, 0.31, 1.26)
    put('bead', 0x2cc9df, x, 0, z - 1, 1.3, 0.18, 1.45)
    put('bead', 0xfff0ac, 9 * Math.cos(i * 4.4), 0, 4.9 * Math.sin(i * 2.4), 0.47, 0.017, 0.24)
  }
  for (const s of [-1, 1]) {
    for (const z of [-4, 1.9]) {
      const x = s * 9
      put('disc', wood, x, 1.97, z, 0.23, 4, 0.23, 0, 0, s * 0.12)
      for (let j = 0; j < 8; j++) {
        const a = (j * Math.PI) / 4
        put(
          'bead',
          j % 2 ? 0x2d995c : 0x89ca48,
          x - s * 0.23 + Math.sin(a),
          3.88,
          z + Math.cos(a),
          0.49,
          0.19,
          1.39,
          0.32,
          a,
        )
      }
      for (const dx of [-0.32, 0.32]) put('bead', wood, x + dx, 3.56, z + 0.28, 0.3)
    }
    const x = s * 5,
      z = -5.15
    put('disc', white, x, 1.37, z, 0.081, 2.74, 0.081)
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5
      put(
        'bead',
        i % 2 ? white : s > 0 ? red : gold,
        x + 0.8 * Math.sin(a),
        2.72,
        z + 0.8 * Math.cos(a),
        0.5,
        0.21,
        1.1,
        0.35,
        a,
      )
    }
    put('bead', red, x, 3.16, z, 0.14)
    put('panel', s > 0 ? red : 0x5495f9, x, 0.02, z, 2.8, 0.04, 1.28)
    for (let i = 0; i < 5; i++) put('panel', white, x + i * 0.55 - 1.08, 0.05, z, 0.21, 0.02, 1.25)
  }
}

function souvenir(prize) {
  const group = new T.Group()
  const { put, finish } = roomBuilder(group)
  if (prize === 'snowman') {
    put('bead', white, 0, 0.73, 0, 0.86)
    put('bead', white, 0, 1.81, 0, 0.63)
    put('disc', red, 0, 1.32, 0, 0.64, 0.18, 0.64)
    put('disc', ink, 0, 2.32, 0, 0.71, 0.11, 0.71)
    put('disc', ink, 0, 2.59, 0, 0.48, 0.48, 0.48)
    put('partyCone', 0xff8134, 0, 1.8, 0.81, 0.36, 0.74, 0.36, Math.PI / 2)
    for (const s of [-1, 1]) {
      put('bead', ink, s * 0.23, 1.99, 0.55, 0.076)
      put('disc', wood, s, 1.06, 0, 0.055, 1.21, 0.055, 0, 0, -s * 0.86)
    }
    for (const y of [0.56, 0.94]) put('bead', ink, 0, y, 0.82, 0.087)
  } else if (prize === 'sandcastle') {
    put('panel', 0xf3a648, 0, 0.55, 0, 2, 1.1, 0.8)
    put('schoolDoor', wood, 0, 0, 0.4, 0.59, 0.76, 0.08)
    for (const x of [-1, 0, 1]) {
      const h = x === 0 ? 2.16 : 1.55
      put('disc', 0xffbd54, x, h / 2, -0.28, 0.54, h, 0.54)
      put('partyCone', red, x, h + 0.5, -0.28, 1.6, 1.29, 1.6)
    }
  } else {
    for (let i = 0; i < 8; i++)
      put('bead', 0x807481, Math.sin((i * Math.PI) / 4), 0.21, Math.cos((i * Math.PI) / 4), 0.35, 0.23, 0.35)
    for (const s of [-1, 1]) put('disc', wood, 0, 0.43, 0, 0.17, 2, 0.17, 0, s, 1.57)
    for (const s of [-1, 0, 1])
      put(
        'waterDrop',
        s === 0 ? gold : 0xff6935,
        s * 0.32,
        1,
        s === 0 ? 0.3 : 0,
        1.24,
        1.64,
        1.21,
        0,
        0,
        -s * 0.4,
      )
  }
  finish()
  group.position.set(0, 0, -2.4)
  return group
}

export function makeHoliday(scene) {
  const places = new Map()
  const coins = stars.map(([x, z]) => {
    const mesh = new T.Mesh(
      pieces.star,
      new T.MeshStandardMaterial({ color: gold, emissive: 0xff8500, emissiveIntensity: 0.52 }),
    )
    const edge = new T.Mesh(pieces.star, new T.MeshBasicMaterial({ color: 0xfffada }))
    edge.scale.set(1.17, 1.17, 0.54)
    mesh.add(edge)
    mesh.position.set(x, 1, z)
    scene.add(mesh)
    return mesh
  })
  const flakes = new T.InstancedMesh(pieces.bead, new T.MeshBasicMaterial({ color: 0xffffff }), 250)
  flakes.frustumCulled = false
  scene.add(flakes)
  const pose = new T.Object3D()
  let current
  return (p, time, camera, aspect, t) => {
    const { weather, snow, prize } = forecast(p.trip, time)
    if (!places.has(weather)) {
      const land = new T.Group()
      const { put, finish } = roomBuilder(land)
      if (p.trip === 'Spain') beach(put)
      else lakeside(put, snow, weather)
      finish()
      const reward = souvenir(prize)
      land.add(reward)
      scene.add(land)
      places.set(weather, { land, reward })
    }
    const changed = current !== places.get(weather) || current.reward.visible !== (p.stars === allStars)
    if (current) current.land.visible = false
    current = places.get(weather)
    current.land.visible = true
    current.reward.visible = p.stars === allStars
    scene.background = new T.Color(p.trip === 'Spain' ? 0x27b5e0 : snow !== undefined ? 0xa2d7f0 : 0x5bbdd9)
    coins.forEach((star, i) => {
      star.visible = !(p.stars & (1 << i))
      star.position.y = 0.93 + 0.14 * Math.sin(t * 3 + i)
      star.rotation.set(-0.49, 0.6 * Math.cos(t * 2 + i), 0.19 * Math.sin(t * 3))
    })
    flakes.count = snow === undefined ? 0 : [12, 90, 250][snow]
    for (let i = 0; i < flakes.count; i++) {
      pose.position.set(
        11 * Math.sin(1.7 * i) + Math.sin(t + i),
        7 - ((i * 0.73 + t * 1.8) % 7),
        6 * Math.cos(i * 1.25),
      )
      pose.scale.setScalar(0.026 + (i % 5) * 0.007)
      pose.updateMatrix()
      flakes.setMatrixAt(i, pose.matrix)
    }
    flakes.instanceMatrix.needsUpdate = true
    const h = Math.max(6.7, 4.4 / aspect),
      w = h * aspect
    const reach = Math.max(0, 11 - w)
    const x = T.MathUtils.clamp(p.x * 0.95, -reach, reach)
    Object.assign(camera, { left: -w, right: w, top: h, bottom: -h })
    camera.updateProjectionMatrix()
    camera.position.set(x, 15, 17)
    camera.lookAt(x, 0.5, -0.7)
    camera.updateMatrixWorld()
    return changed
  }
}
