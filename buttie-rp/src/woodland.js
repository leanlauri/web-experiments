import * as T from 'three'
import { roomBuilder } from './interior.js'
import { pieces, ball } from './toys.js'
import { swingAngle } from './forestPlay.js'
import { schoolhouse } from './school.js'
import { trails, school, schoolZ, ponds, mushrooms, blossom, markers, worldPoint } from './trails.js'

const wood = 0x965139,
  honey = 0xe8994e,
  cream = 0xfff1bf,
  yellow = 0xffdc3e
const tau = Math.PI * 2

function pond(group, put, animate) {
  for (const [x] of ponds) {
    put('disc', 0xffdd97, x, 0.008, 0, 3.04, 0.012, 3.15)
    put('disc', 0x6eeddd, x, 0.017, 0, 2.77, 0.013, 2.88)
    put('disc', 0x39bce9, x, 0.025, 0, 2.51, 0.01, 2.59)
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6 + 0.4,
        px = x + Math.sin(a) * 1.85,
        pz = Math.cos(a) * 1.85
      put('lilyPad', i % 2 ? 0x87d344 : 0x50c070, px, 0.056, pz, 0.46, 0.6, 0.43, 0, a)
      if (i % 2 === 0) continue
      for (let j = 0; j < 6; j++) {
        const b = (j * tau) / 6
        put(
          'bead',
          0xff9ed5,
          px + 0.14 * Math.sin(b),
          0.14,
          pz + 0.14 * Math.cos(b),
          0.09,
          0.09,
          0.19,
          -0.4,
          b,
        )
      }
      put('bead', yellow, px, 0.22, pz, 0.106)
    }
    const duck = new T.Group()
    group.add(duck)
    ball(duck, yellow, 0, 0.22, 0, 0.39, 0.29, 0.49)
    ball(duck, yellow, 0, 0.58, 0.23, 0.3)
    ball(duck, 0xff8238, 0, 0.51, 0.51, 0.16, 0.075, 0.14)
    for (const side of [-1, 1]) {
      ball(duck, 0x41273e, side * 0.127, 0.626, 0.495, 0.043)
      ball(duck, 0xffad33, side * 0.335, 0.25, -0.06, 0.105, 0.15, 0.3)
      put('rim', 0xc3fffb, x, 0.037, 0, side > 0 ? 1.27 : 0.93, 0.04, side > 0 ? 1.05 : 0.78)
    }
    animate.push((t, frame) => {
      const feeding = frame.players.some((p) => p.outing?.kind === 'ducks')
      duck.position.set(x + 0.38 * Math.sin(t * 0.8), 0.04 + 0.04 * Math.sin(t * 3 + x), 0.25 * Math.cos(t))
      duck.rotation.y = -Math.sign(x) * 0.68 + Math.sin(t * 0.8) * 0.38
      duck.rotation.x = feeding ? Math.max(0, Math.sin(t * 7)) * 0.84 : 0
      if (feeding) {
        duck.position.x = Math.sign(x) * 2.65
        duck.rotation.y = (-Math.sign(x) * Math.PI) / 2
      }
    })
  }
  for (let i = -6; i <= 6; i++) put('panel', i % 2 ? honey : 0xf9bb6a, 0, 0.027, i * 0.49, 2.78, 0.05, 0.46)
  for (const s of [-1, 1]) {
    for (const z of [-2.95, 0, 2.95]) {
      put('disc', wood, s * 1.35, 0.46, z, 0.13, 0.92, 0.13)
      put('bead', yellow, s * 1.35, 0.96, z, 0.165)
    }
    put('cushion', honey, s * 1.35, 0.7, 0, 0.15, 0.16, 6.1)
  }
}

function picnic(put) {
  const pattern = [0xfff6d9, 0xff9b98, 0xff515e]
  for (let i = 0; i < 9; i++)
    for (let j = 0; j < 7; j++)
      put('panel', pattern[(i % 2) + (j % 2)], (i - 4) * 0.64, 0.025, (j - 3) * 0.64, 0.64, 0.04, 0.64)
  for (const s of [-1, 1]) {
    for (let i = -9; i <= 9; i++) put('cushion', cream, i * 0.31, 0.03, s * 2.32, 0.1, 0.047, 0.24)
    put('disc', cream, s * 1.9, 0.075, 1, 0.62, 0.08, 0.62)
    for (let i = 0; i < 3; i++) {
      put('disc', 0xf3a049, s * 1.9, 0.19 + i * 0.14, 1, 0.46, 0.14, 0.46)
      put('disc', 0xd76b38, s * 1.9, 0.23 + i * 0.14, 1, 0.468, 0.048, 0.468)
    }
    put('cushion', yellow, s * 1.9, 0.58, 1, 0.33, 0.1, 0.28, 0, 0.34)
  }
  const x = -1.65
  put('cushion', honey, x, 0.43, -1, 1.58, 0.8, 1.12)
  put('rim', wood, x, 0.89, -1, 0.81, 0.81, 0.64, Math.PI / 2)
  for (let i = 0; i < 3; i++) put('panel', 0xbc6538, x, 0.24 + 0.26 * i, -1, 1.62, 0.08, 1.16)
  for (let i = 0; i < 3; i++) {
    const px = x - 0.49 + i * 0.49
    put('bead', i === 1 ? 0x95d74b : 0xf8435d, px, 0.93, -0.9, 0.28)
    put('bead', 0x52ae47, px + 0.095, 1.21, -0.9, 0.16, 0.065, 0.09, 0, 0, 0.52)
  }
  put('disc', 0x3ec5cc, 1.78, 0.64, -1.34, 0.4, 1.2, 0.4)
  put('disc', cream, 1.78, 1.28, -1.34, 0.43, 0.22, 0.43)
  put('cheek', 0xff5773, 1.78, 0.7, -0.94, 4)
}

function grove(prop) {
  for (const [i, [x, z, r]] of mushrooms.entries()) {
    const { put, finish } = prop(x, z, 2.4 * r)
    const h = r * 4.55
    put('bead', cream, x, h * 0.4, z, r, h * 0.63, r)
    put('bead', 0xffcc79, x, h * 0.88, z, r * 2.57, r * 0.54, r * 2.57)
    put('bead', [0xfa435c, 0xff823e, 0xb276ee, 0xf35488][i], x, h, z, r * 2.8, r * 1.77, r * 2.8)
    for (let j = 0; j < 9; j++) {
      const a = (j * tau) / 9
      put(
        'bead',
        cream,
        x + r * 2.23 * Math.sin(a),
        h + r * 1.06,
        z + r * 2.23 * Math.cos(a),
        r * 0.4,
        r * 0.38,
        r * 0.15,
        -0.88,
        a,
      )
    }
    put('bead', cream, x, h + r * 1.7, z, r * 0.8, r * 0.12, r * 0.8)
    for (const side of [-1, 1])
      put('bead', 0x572a44, x + side * r * 0.38, h * 0.46, z + r * 0.93, 0.09, 0.13, 0.067)
    put('smile', 0x572a44, x, h * 0.41, z + r, 1.9 * r)
    finish()
  }
}

function glade(group, put, animate, prop) {
  const [[x, z, r]] = blossom
  const trunk = prop(x, z, r)
  trunk.put('disc', wood, x, 2.75, z, r, 5.5, r)
  trunk.finish()
  put('disc', wood, -0.56, 4.48, z, 0.27, 5.83, 0.27, 0, 0, -1.43)
  for (let i = 0; i < 10; i++) {
    const a = (tau * i) / 10
    put(
      'bead',
      [0xf9679f, 0xff8dc8, 0xffb3cd][i % 3],
      x + 1.27 + Math.cos(a) * 3.16,
      6.3 + Math.sin(a * 3) * 0.57,
      z + 2.18 * Math.sin(a),
      2.65,
      2.07,
      2.46,
    )
  }
  put('bead', 0xff9fca, x + 1, 7.86, z, 3.8, 2, 3.64)
  const swing = new T.Group()
  group.add(swing)
  swing.position.set(1.05, 4.67, z)
  const seat = roomBuilder(swing)
  for (const side of [-1, 1]) {
    put('rim', honey, 1.05 + side * 0.88, 4.7 + side * 0.12, z, 0.36, 0.36, 0.36, 0, Math.PI / 2, Math.PI / 2)
    seat.put('disc', 0xf3bc64, side * 0.88, -1.91, 0, 0.048, 4.06, 0.048)
  }
  seat.put('cushion', honey, 0, -3.94, 0, 2.08, 0.21, 0.97)
  seat.finish()
  const petals = Array.from({ length: 24 }, () => ball(group, 0xff98c3, 0, 0, 0, 0.1, 0.04, 0.07))
  animate.push((t, frame) => {
    swing.rotation.x = frame.players.some((p) => p.outing?.kind === 'swing')
      ? swingAngle(frame.time)
      : 0.16 * Math.sin(1.7 * t)
    petals.forEach((petal, i) => {
      const y = 5 - ((t * 0.73 + i * 1.29) % 5)
      petal.position.set(Math.sin(31 * i) * 4 + Math.cos(t + i), y, z + 3 * Math.sin(i * 3.53))
      petal.rotation.z = t * 2 + i
    })
  })
}

function butterfly(group, color, index, animate) {
  const body = new T.Group()
  group.add(body)
  ball(body, 0x5d3546, 0, 0, 0, 0.034, 0.14, 0.043)
  const material = new T.MeshStandardMaterial({ color })
  const wings = [-1, 1].map((side) => {
    const mesh = new T.Mesh(pieces.butterflyWing, material)
    mesh.scale.x = side
    body.add(mesh)
    return mesh
  })
  animate.push((t) => {
    const a = t * 0.77 + index * 2.1
    body.position.set(Math.sin(a) * 3.4, 1.57 + 0.56 * Math.sin(3 * a), 2 + Math.cos(a * 1.7) * 1.54)
    body.rotation.z = 0.38 * Math.cos(a)
    for (const wing of wings) wing.rotation.y = wing.scale.x * (0.6 + 0.58 * Math.sin(16 * t + index))
  })
}

export function woodland(scene) {
  const props = []
  const clearings = trails.map(({ x, z, ux, uz, color }, i) => {
    const group = new T.Group()
    group.position.set(x, 0, z)
    group.rotation.y = Math.atan2(-ux, -uz)
    scene.add(group)
    const { put, finish } = roomBuilder(group)
    // Hide a whole prop when the follow camera passes behind it.
    function prop(dx, dz, r) {
      const model = new T.Group()
      group.add(model)
      props.push([model, ...worldPoint(trails[i], dx, dz), r])
      return roomBuilder(model)
    }
    const animate = []
    if (i === 0) pond(group, put, animate)
    if (i === 1) picnic(put)
    if (i === 2) grove(prop)
    if (i === 3) glade(group, put, animate, prop)
    if (trails[i] === school) {
      const schoolModel = schoolhouse(group, animate)
      props.push([schoolModel, ...worldPoint(school, 0, schoolZ), 4.6])
    }
    for (let j = 0; j < 3; j++) butterfly(group, [0xff649d, yellow, 0x70e0ff][j], j, animate)
    // Colour-coded trail markers at the village edge and loop junction.
    for (const [dx, dz, r] of markers) {
      const { put, finish } = prop(dx, dz, 1.65)
      put('disc', wood, dx, 0.72, dz - 0.11, r, 1.44, r)
      put('disc', wood, dx, 1.46, dz, 0.72, 0.16, 0.72, Math.PI / 2)
      put('disc', color, dx, 1.46, dz, 0.64, 0.19, 0.64, Math.PI / 2)
      put('trailArrow', cream, dx, 1.46, dz + 0.115, 0.7, 0.98, 0.67, 0, 0, Math.PI / 2)
      finish()
    }
    finish()
    return { group, animate }
  })
  return (t, x, z, yaw, dist, frame) => {
    const sin = Math.sin(yaw),
      cos = Math.cos(yaw)
    for (const [model, px, pz, r] of props) {
      const along = (px - x) * sin + (pz - z) * cos
      const across = (px - x) * cos - (pz - z) * sin
      model.visible = along < 0 || along > dist + r || Math.abs(across) > r + 0.65
    }
    for (const { group, animate } of clearings) {
      const range = Math.hypot(group.position.x - x, group.position.z - z)
      group.visible = range < 48
      if (range < 26) for (const move of animate) move(t, frame)
    }
  }
}
