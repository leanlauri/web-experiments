import * as T from 'three'
import { sleepingBags, familyX } from './family.js'
import { makeDen } from './den.js'
import { bedtime, nightWindow } from './night.js'
import { pieces } from './toys.js'
import { bedFor, beds, sink, library, piano, furniture } from './house.js'

// A cutaway playhouse. Batch the static Sculta pieces, keeping props that move separate.
export function roomBuilder(group) {
  const batches = new Map(),
    dummy = new T.Object3D()
  function put(shape, color, x, y, z, w, h = w, d = w, rx = 0, ry = 0, rz = 0) {
    dummy.position.set(x, y, z)
    dummy.scale.set(w, h, d)
    dummy.rotation.set(rx, ry, rz, 'YXZ')
    dummy.updateMatrix()
    if (!batches.has(shape)) batches.set(shape, [])
    batches.get(shape).push([dummy.matrix.clone(), new T.Color(color)])
  }
  function finish() {
    const mat = new T.MeshStandardMaterial({ roughness: 0.89 })
    for (const [shape, parts] of batches) {
      const mesh = new T.InstancedMesh(pieces[shape], mat, parts.length)
      parts.forEach(([matrix, color], index) => {
        mesh.setMatrixAt(index, matrix)
        mesh.setColorAt(index, color)
      })
      mesh.castShadow = mesh.receiveShadow = true
      group.add(mesh)
    }
  }
  return { put, finish }
}

const vanilla = 0xfff0ce,
  white = 0xfffaf0,
  honey = 0xf39b41,
  wood = 0xb46542,
  dark = 0x774039,
  rose = 0xf7749f,
  pink = 0xffafbf,
  aqua = 0x40b8b4,
  mint = 0x95ead3,
  blue = 0x56b6e6,
  violet = 0x9b83de,
  lemon = 0xffda49

function makeTaco() {
  const taco = new T.Group()
  const { put, finish } = roomBuilder(taco)
  for (const s of [-1, 1]) put('taco', 0xffbe28, 0, 0, s * 0.14, 1, 1, 1, s * 0.19)
  for (let i = 0; i < 9; i++) {
    const x = (i - 4) * 0.1,
      y = 0.39 * Math.sqrt(1 - x * x * 4)
    put('bead', i % 2 ? 0x95db37 : 0x50ac38, x, y, 0.01, 0.105, 0.138, 0.18)
    if (i % 2) put('panel', 0xf54136, x, y + 0.095, 0.034, 0.14, 0.12, 0.17, 0.12, i, 0.31)
    put('bead', honey, x * 0.84, y * 0.55, 0.208, 0.021, 0.022, 0.018)
  }
  finish()
  return taco
}

function snacks() {
  const menu = { taco: makeTaco() }
  for (const name of ['pancakes', 'cupcake', 'berry']) {
    const snack = (menu[name] = new T.Group())
    const { put, finish } = roomBuilder(snack)
    if (name === 'pancakes') {
      for (let i = 0; i < 3; i++) {
        put('disc', 0xffc364, 0, 0.08 + i * 0.12, 0, 0.377, 0.12, 0.377)
        put('disc', 0xd27a35, 0, 0.134 + i * 0.12, 0, 0.37, 0.038, 0.37)
      }
      put('cushion', lemon, 0, 0.424, 0, 0.248, 0.068, 0.19, 0, 0.6)
      for (let i = 0; i < 3; i++) put('bead', 0x59429e, 0.23 * Math.sin(i), 0.435, 0.23 * Math.cos(i), 0.075)
    } else if (name === 'cupcake') {
      put('tub', violet, 0, 0.168, 0, 0.31, 0.34, 0.31)
      for (let i = 0; i < 3; i++)
        put('bead', i === 1 ? white : pink, 0, 0.36 + i * 0.103, 0, 0.34 - i * 0.08, 0.128, 0.34 - i * 0.08)
      put('bead', 0xe93c58, 0, 0.72, 0, 0.093)
    } else {
      put('berry', 0xfa405b, 0, 0.352, 0, 1.24, 1.34, 1.24)
      for (let i = 0; i < 7; i++) {
        const a = (i * Math.PI * 2) / 7
        put('bead', 0x72bd40, Math.sin(a) * 0.13, 0.64, Math.cos(a) * 0.13, 0.079, 0.052, 0.162, 0, a)
        for (let j = 0; j < 2; j++) {
          const r = j ? 0.34 : 0.264
          put(
            'bead',
            vanilla,
            r * Math.sin(a + j * 0.4),
            0.236 + j * 0.201,
            r * Math.cos(a + j * 0.4),
            0.022,
            0.037,
            0.022,
          )
        }
      }
    }
    finish()
  }
  return menu
}

export function makeInterior() {
  const home = new T.Group()
  const { put, finish } = roomBuilder(home)
  const box = (...args) => put('panel', ...args)
  const soft = (...args) => put('cushion', ...args)
  const ball = (...args) => put('bead', ...args)
  const disc = (...args) => put('disc', ...args)
  const rim = (...args) => put('rim', ...args)
  const heart = (c, x, y, z, size) => put('cheek', c, x, y, z, size)
  const [bed, loo, bath, couch, table] = furniture
  const rug = (x, z, w, d, c, border) => {
    disc(border, x, 0.033, z, w, 0.049, d)
    disc(c, x, 0.062, z, w - 0.11, 0.037, d - 0.11)
    rim(border, x, 0.083, z, w - 0.21, 0.018, d - 0.21)
  }
  function plant(x, y, z, s = 1) {
    put('tub', 0xf7915f, x, y + 0.28 * s, z, 0.34 * s, 0.6 * s, 0.34 * s)
    rim(vanilla, x, y + 0.51 * s, z, 0.36 * s, 0.65 * s, 0.36 * s)
    disc(dark, x, y + 0.52 * s, z, 0.31 * s, 0.04 * s, 0.31 * s)
    for (let i = -2; i <= 2; i++) {
      ball(
        i % 2 ? 0x50ab68 : 0x89ca4a,
        x + i * 0.125 * s,
        y + (0.97 - 0.093 * Math.abs(i)) * s,
        z + Math.sin(i) * 0.19 * s,
        0.14 * s,
        0.5 * s,
        0.13 * s,
        0,
        0,
        -0.52 * i,
      )
    }
  }
  const panes = []
  function windowAt(x, y, w) {
    const z = -5.85
    panes.push(nightWindow(home, x, y, z + 0.242, w, 2.24))
    soft(wood, x, y, z, w + 0.31, 2.52, 0.26)
    box(0x7ad4fa, x, y, z + 0.13, w, 2.24, 0.088)
    ball(0xffed75, x + w * 0.25, y + 0.53, z + 0.19, 0.34, 0.34, 0.046)
    for (let i = 0; i < 4; i++)
      ball(white, x - w * 0.34 + 0.21 * i, y + 0.46 + Math.sin(i) * 0.11, z + 0.19, 0.29, 0.18, 0.04)
    for (const s of [-1, 1]) {
      ball(s < 0 ? 0x77c74b : 0x98d35c, x + w * 0.22 * s, y - 0.9, z + 0.22, w * 0.29, 0.49, 0.055)
      for (let j = 0; j < 3; j++)
        soft(
          s < 0 ? 0xff93ad : 0xff9cb7,
          x + s * (w * 0.5 - 0.13 * j),
          y + 0.03,
          z + 0.38,
          0.25,
          2.56,
          0.23,
          0,
          0,
          -s * 0.035 * j,
        )
      soft(lemon, x + s * (w * 0.5 - 0.13), y - 0.34, z + 0.49, 0.61, 0.16, 0.12)
    }
    box(vanilla, x, y, z + 0.28, 0.097, 2.27, 0.1)
    box(vanilla, x, y, z + 0.28, w, 0.1, 0.1)
    soft(vanilla, x, y - 1.11, z + 0.34, w + 0.54, 0.21, 0.53)
    box(wood, x, y + 1.31, z + 0.35, w + 0.71, 0.1, 0.13)
    for (const s of [-1, 1]) ball(honey, x + s * (w / 2 + 0.4), y + 1.31, z + 0.35, 0.121)
  }
  // Honey floorboards and scalloped trim around the four rooms.
  box(wood, 0, -0.39, 0.75, 36.58, 0.69, 14.08)
  box(0xffbe78, 0, -0.18, 0.75, 36.43, 0.34, 13.92)
  for (let i = 0; i < 27; i++) {
    const z = -5.75 + i * 0.5
    for (let j = 0; j < 9; j++)
      box([0xffcc89, 0xfcc27e, 0xffd697][(i + j * 7) % 3], -16 + j * 4, -0.052, z, 3.994, 0.095, 0.493)
  }
  for (let i = 0; i < 10; i++)
    for (let j = 0; j < 8; j++) {
      const x = 0.4 + i * 0.8,
        z = -5.625 + j * 0.75
      box((i + j) % 2 === 0 ? 0xa4e4e6 : 0xe9fff6, x, -0.021, z, 0.787, 0.068, 0.736)
      box((i + j) % 2 === 0 ? 0xffdf8b : 0xfff4ce, x, -0.021, -z, 0.787, 0.068, 0.736)
    }
  for (const s of [-1, 1]) {
    const wall = s < 0 ? 0xffbad5 : 0x93dcdc
    box(wall, 4 * s, 2.09, -6.12, 8.06, 4.18, 0.27)
    box(white, 4 * s, 4.2, -6.12, 8.09, 0.16, 0.36)
    box(vanilla, 4 * s, 0.23, -5.95, 8.02, 0.46, 0.17)
    box(wall, 18.08 * s, 1.56, -3.04, 0.26, 3.15, 6.17)
    box(white, 18.08 * s, 3.15, -3.04, 0.34, 0.16, 6.27)
    box(s < 0 ? 0xf9bb8a : 0xf99e65, 18.08 * s, 0.68, s < 0 ? 3 : 1, 0.26, 1.42, s < 0 ? 6.17 : 2.17)
    box(vanilla, 18.08 * s, 1.4, s < 0 ? 3 : 1, 0.33, 0.13, s < 0 ? 6.17 : 2.17)
    box(s < 0 ? 0xfcab98 : mint, s * 6.95, 0.78, 0, 8.1, 1.56, 0.26)
    box(vanilla, s * 6.95, 1.56, 0, 8.14, 0.135, 0.33)
    box(wood, s * 9.74, 0.19, 7.5, 16.56, 0.41, 0.22)
    box(vanilla, s * 9.74, 0.44, 7.5, 16.6, 0.105, 0.29)
    for (let i = 0; i < 13; i++)
      for (let j = 0; j < 5; j++) {
        const x = s * (0.49 + i * 0.59)
        if (s > 0) box((i + j) % 2 ? 0x8ddbd6 : 0xa7e9dd, x, 0.91 + j * 0.64, -5.972, 0.57, 0.616, 0.05)
        else if ((i + j) % 2) heart(0xffe6f4, x, 0.9 + j * 0.696, -5.94, 1.72)
      }
  }
  box(violet, 0, 1.1, -4.08, 0.24, 2.2, 3.84)
  box(vanilla, 0, 2.24, -4.08, 0.32, 0.16, 3.94)
  windowAt(-5.3, 2.51, 2.86)
  windowAt(5.72, 2.5, 2.55)
  // A star mat and toy-block arch mark the way into the playroom.
  rug(0, -1.03, 1.1, 0.78, violet, vanilla)
  put('star', lemon, 0, 0.12, -1.03, 0.83, 0.83, 0.3, -Math.PI / 2)
  for (const side of [-1, 1])
    for (let i = 0; i < 4; i++)
      soft([aqua, rose, lemon, blue][i], side * 0.766, 0.27 + i * 0.54, -2.16, 0.44, 0.54, 0.26)
  soft(rose, 0, 2.39, -2.16, 2.13, 0.48, 0.36)
  put('star', lemon, 0, 2.45, -1.95, 0.69)
  // Bedroom, with a folded quilt, soft pillows, bedside lamp and shelves.
  rug(-4.83, -3.14, 3.07, 2.77, 0xf3a4cb, 0xfff2d9)
  soft(0xbd6e55, bed.x, 0.46, bed.z, bed.w, 0.78, bed.d)
  soft(rose, bed.x, 1.04, -5.55, 3.52, 1.98, 0.28)
  soft(white, bed.x, 0.87, bed.z, 3.28, 0.49, 4.07)
  for (const s of [-1, 1]) soft(vanilla, bed.x + 0.71 * s, 1.27, -4.88, 1.46, 0.48, 0.89, 0.26, 0, s * 0.05)
  soft(0xb188e3, bed.x, 1, -3.02, 3.43, 0.61, 2.99)
  soft(0xefd4ff, bed.x, 1.26, -4.05, 3.45, 0.27, 0.39)
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 3; j++) {
      put(
        'cheek',
        (i + j) % 2 ? pink : vanilla,
        bed.x + (i - 2) * 0.533,
        1.31,
        -3.6 + j * 0.61,
        2.4,
        2.4,
        1,
        -Math.PI / 2,
      )
    }
  soft(wood, -2.91, 0.54, -5.11, 1.27, 1.06, 1.26)
  soft(honey, -2.91, 0.6, -4.47, 1.12, 0.73, 0.11)
  ball(vanilla, -2.91, 0.61, -4.37, 0.094)
  disc(rose, -2.91, 1.13, -5.11, 0.34, 0.12, 0.34)
  disc(honey, -2.91, 1.47, -5.11, 0.064, 0.63, 0.064)
  const sleep = bedtime(home, bed)
  const quilt = new T.Group()
  const cover = roomBuilder(quilt)
  cover.put('cushion', 0xaf80de, 0, 0.49, 0, 3.4, 1.04, 1.94)
  cover.put('cushion', 0xffd4ee, 0, 0.94, -0.74, 3.46, 0.33, 0.51)
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 2; j++)
      cover.put(
        'cheek',
        (i + j) % 2 ? pink : vanilla,
        (i - 2) * 0.54,
        1.014,
        -0.15 + j * 0.58,
        2.4,
        2.4,
        1,
        -Math.PI / 2,
      )
  cover.finish()
  quilt.position.set(bed.x, 1.17, -2.52)
  home.add(quilt)
  ball(vanilla, -2.91, 2.26, -5.11, 0.106)
  box(wood, -1.69, 2.81, -5.74, 2.27, 0.14, 0.53)
  for (let i = 0; i < 5; i++)
    box(
      [aqua, violet, lemon, rose, pink][i],
      -2.38 + i * 0.217,
      3.2,
      -5.72,
      0.19,
      0.59 + (i % 2) * 0.18,
      0.32,
      0,
      0,
      i === 4 ? -0.24 : 0,
    )
  plant(-0.93, 2.89, -5.72, 0.62)
  // Two side wings. Leave archways open at both ends of each passage.
  for (const s of [-1, 1]) {
    const trim = s < 0 ? violet : aqua
    box(s < 0 ? 0xffbad5 : 0x93dcdc, s * 9.5, 2.09, -6.12, 3, 4.18, 0.27)
    box(s < 0 ? 0xa2a0ed : 0xffc073, s * 14.5, 2.09, -6.12, 7, 4.18, 0.27)
    box(white, s * 13, 4.2, -6.12, 10, 0.16, 0.36)
    box(trim, s * 11, 1.35, -4.3, 0.24, 2.7, 3.4)
    box(vanilla, s * 11, 2.73, -4.3, 0.32, 0.13, 3.42)
    box(trim, s * 15.8, 0.87, 0, 4.4, 1.74, 0.26)
    box(vanilla, s * 15.8, 1.77, 0, 4.42, 0.13, 0.34)
    windowAt(s * 15.45, 2.58, 2.51)
    rug(s * 12.26, 0, 1.11, 1.18, trim, vanilla)
    put('star', lemon, s * 12.26, 0.115, 0, 0.98, 0.98, 0.23, -Math.PI / 2)
    for (let i = 0; i < 5; i++) {
      const x = s * (11.49 + i * 0.458)
      put(
        'star',
        i % 2 ? lemon : white,
        x,
        3.62 - 0.48 * Math.sin(i * 0.785),
        -5.89,
        0.32,
        0.32,
        0.21,
        0,
        0,
        i,
      )
    }
    const bed = beds[s < 0 ? 1 : 2]
    rug(bed.x, -3.18, 2.44, 2.76, s < 0 ? 0x7176cc : 0xff9d64, white)
    soft(wood, bed.x, 0.46, bed.z, bed.w, 0.78, bed.d)
    soft(trim, bed.x, 1.04, -5.55, 3.52, 1.98, 0.28)
    soft(white, bed.x, 0.87, bed.z, 3.28, 0.49, 4.07)
    for (const n of [-1, 1]) soft(vanilla, bed.x + 0.71 * n, 1.27, -4.88, 1.46, 0.48, 0.89, 0.26)
    soft(trim, bed.x, 1, -3.02, 3.43, 0.61, 2.99)
    soft(s < 0 ? pink : mint, bed.x, 1.26, -4.05, 3.45, 0.27, 0.39)
    for (let i = -1; i <= 1; i++)
      for (let j = 0; j < 3; j++)
        put(
          'star',
          (i + j) % 2 ? lemon : white,
          bed.x + i * 0.83,
          1.319,
          -3.49 + j * 0.74,
          0.46,
          0.46,
          0.095,
          -Math.PI / 2,
          0.27 * i,
        )
    plant(12.05 * s, 0, -5.24)
    rug(s * 14.61, 4.12, 2.88, 2.26, s < 0 ? mint : pink, white)
    plant(s * 17.38, 0, 5.92)
  }
  windowAt(-9.18, 2.43, 2.01)
  rug(-9.27, -3.2, 1.25, 1.94, pink, vanilla)
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 8; j++)
      box((i + j) % 2 ? 0xa4e4e6 : 0xe9fff6, 8.36 + i * 0.75, -0.021, -5.625 + j * 0.75, 0.74, 0.068, 0.736)
  // Sink, mirror, taps and a cup of toothbrushes.
  const sx = sink.x
  soft(aqua, sx, 0.59, -5.18, 2.36, 1.17, 1.38)
  soft(white, sx, 1.2, -5.18, 2.48, 0.21, 1.52)
  disc(blue, sx, 1.32, -5.07, 0.71, 0.054, 0.43)
  rim(white, sx, 1.35, -5.07, 0.81, 0.62, 0.49)
  disc(honey, sx, 1.61, -5.6, 0.074, 0.64, 0.074)
  soft(honey, sx, 1.89, -5.37, 0.154, 0.16, 0.56)
  rim(honey, sx, 2.91, -5.785, 0.89, 1, 0.92, Math.PI / 2)
  ball(0xc3eeff, sx, 2.91, -5.785, 0.805, 0.833, 0.062)
  for (let i = 0; i < 2; i++)
    soft(white, sx - 0.36 + i * 0.21, 3.04, -5.717, 0.075, 0.68 - 0.23 * i, 0.026, 0, 0, -0.64)
  put('tub', rose, sx + 0.924, 1.521, -5.16, 0.19, 0.425, 0.19)
  for (const s of [-1, 1]) {
    box(s < 0 ? blue : lemon, sx + 0.924 + s * 0.086, 1.824, -5.16, 0.082, 0.658, 0.092, 0, 0, -s * 0.162)
    soft(white, sx + 0.924 + s * 0.131, 2.09, -5.12, 0.117, 0.17, 0.12)
  }
  // Library shelves, a big open book and a reading cushion.
  const lx = library.x
  box(dark, lx, 1.17, 0.54, 4.39, 2.3, 0.22)
  for (let j = 0; j < 3; j++) {
    box(wood, lx, 0.12 + j * 1.092, 0.97, 4.44, 0.19, 1.32)
    if (j === 2) break
    for (let i = 0; i < 13; i++) {
      const h = 0.63 + 0.23 * Math.sin(i + j * 3)
      box(
        [aqua, lemon, blue, pink, rose][(i + j) % 5],
        lx - 1.89 + i * 0.31,
        0.22 + j * 1.092 + h / 2,
        1.04,
        0.28,
        h,
        0.72,
      )
      box(white, lx - 1.89 + i * 0.31, 0.39 + j * 1.092, 1.41, 0.2, 0.043, 0.04)
    }
  }
  for (const s of [-1, 1]) {
    soft(wood, lx + s * 2.15, 1.14, 0.91, 0.16, 2.34, 1.45)
    put('bookPage', vanilla, lx, 2.42, 1.12, s, 1, 1)
  }
  soft(rose, -16.65, 0.23, 4.79, 1.91, 0.54, 1.56, 0, 0.25)
  // Upright piano with ivory keys and a music stand.
  const px = piano.x
  soft(0x65395f, px, 1.13, 0.804, 4.28, 2.24, 1.28)
  box(wood, px, 1.076, 1.866, 4.26, 0.268, 1.18)
  for (let i = 0; i < 14; i++) {
    box(white, px - 1.95 + i * 0.3, 1.265, 1.914, 0.286, 0.164, 1.006)
    if (![2, 6].includes(i % 7)) box(0x331d3b, px - 1.8 + i * 0.3, 1.408, 1.717, 0.162, 0.187, 0.624)
  }
  for (const s of [-1, 1]) {
    soft(0x65395f, px + s * 1.918, 0.56, 2, 0.272, 1.12, 0.37)
    box(vanilla, px + s * 0.493, 1.918, 1.493, 0.96, 0.96, 0.061, -0.19)
    for (let i = 0; i < 4; i++)
      box(dark, px + s * 0.493, 1.74 + i * 0.137, 1.59 - i * 0.027, 0.74, 0.029, 0.03, -0.19)
  }
  const music = new T.Group()
  home.add(music)
  const notes = roomBuilder(music)
  for (let i = 0; i < 5; i++) {
    const x = px - 1.48 + i * 0.74,
      y = 2.76 + 0.32 * Math.cos(i * 4)
    notes.put('bead', i % 2 ? rose : aqua, x, y, 1.09, 0.161, 0.119, 0.101)
    notes.put('panel', i % 2 ? rose : aqua, x + 0.125, y + 0.235, 1.09, 0.074, 0.49, 0.084)
  }
  notes.finish()
  // Bathroom, with a tank, hinged lid, gold tap and a rubber duck in the foam.
  rug(4.58, -2.22, 1.7, 0.78, 0x4ab9d6, white)
  const x = loo.x
  soft(white, x, 1.01, -5.55, 1.66, 1.96, 0.68)
  soft(0xdbf8fd, x, 2, -5.55, 1.77, 0.16, 0.79)
  disc(honey, x + 0.41, 2.12, -5.55, 0.14, 0.09, 0.13)
  put('tub', white, x, 0.43, loo.z, 0.739, 0.85, 0.85)
  disc(blue, x, 0.822, loo.z, 0.58, 0.055, 0.69)
  rim(white, x, 0.88, loo.z, 0.792, 1.07, 0.924)
  ball(white, x, 1.5, -5.12, 0.69, 0.78, 0.107)
  ball(0xd0f0f3, x, 1.5, -4.98, 0.56, 0.63, 0.042)
  box(wood, 1.94, 2.53, -5.79, 1.93, 0.11, 0.44)
  for (let i = 0; i < 3; i++) soft([white, lemon, rose][i], 1.66, 2.68 + i * 0.185, -5.76, 1.04, 0.204, 0.48)
  plant(2.57, 2.59, -5.77, 0.56)
  put('tub', white, bath.x, 0.641, bath.z, 1.93, 1.24, 1.11)
  rim(0xe4fdff, bath.x, 1.15, bath.z, 2.01, 1.4, 1.18)
  disc(0x70ddee, bath.x, 1.15, bath.z, 1.73, 0.074, 0.97)
  for (let i = 0; i < 27; i++) {
    const a = 2.4 * i
    ball(
      i % 2 ? 0xfffaff : 0xc2f4ff,
      bath.x + 1.4 * Math.cos(a),
      1.25 + 0.06 * Math.sin(i),
      bath.z + 0.68 * Math.sin(a),
      0.143 + 0.081 * (i % 3),
    )
  }
  disc(honey, 7.44, 1.32, -4.54, 0.087, 0.99, 0.087)
  soft(honey, 7.19, 1.81, -4.54, 0.68, 0.175, 0.21)
  ball(lemon, 5.46, 1.32, -4.52, 0.373, 0.29, 0.28)
  ball(lemon, 5.36, 1.64, -4.36, 0.259)
  ball(0xf78635, 5.33, 1.6, -4.129, 0.15, 0.06, 0.113)
  for (const s of [-1, 1]) ball(dark, 5.36 + s * 0.108, 1.711, -4.14, 0.036)
  // Living room, with a tufted sofa, throw pillows and books on the coffee table.
  rug(-4.9, 3.28, 2.92, 2.34, 0xe68870, vanilla)
  rim(0xffd59e, -4.9, 0.097, 3.28, 2.29, 0.032, 1.78)
  soft(aqua, couch.x, 0.474, couch.z, 4.18, 0.81, 1.86)
  soft(aqua, couch.x, 1.21, 0.57, 4.15, 1.72, 0.64, -0.11)
  for (const s of [-1, 1]) {
    soft(mint, couch.x + s * 0.843, 0.875, 1.41, 1.77, 0.38, 1.46)
    soft(aqua, couch.x + s * 1.829, 0.988, 1.3, 0.57, 1, 1.86)
    soft(s < 0 ? lemon : rose, couch.x + s * 1.11, 1.49, 1.19, 0.94, 0.87, 0.41, -0.19, 0, s * 0.27)
    heart(white, couch.x + s * 1.11, 1.5, 1.402, 3.65)
  }
  plant(-7.49, 0.02, 2.63, 1.25)
  for (const s of [-1, 1]) disc(wood, -5.18 + s * 0.77, 0.39, 4.34, 0.116, 0.69, 0.116)
  soft(0xefaa60, -5.18, 0.76, 4.34, 2.59, 0.23, 1.21)
  for (let i = 0; i < 2; i++)
    box(i ? pink : blue, -5.56, 0.95 + i * 0.138, 4.34, 0.84, 0.131, 0.59, 0, i * 0.16)
  plant(-4.54, 0.89, 4.31, 0.53)
  // Kitchen counters, cooker, retro fridge, plates and crunchy tacos.
  soft(0xf97867, 7.04, 1.39, 0.888, 1.62, 2.76, 1.45)
  for (const [y, h] of [
    [0.98, 1.7],
    [2.29, 0.8],
  ]) {
    soft(0xff9983, 7.04, y, 1.535, 1.54, h, 0.24)
    soft(white, 6.58, y, 1.707, 0.097, h * 0.41, 0.125)
  }
  for (let i = 0; i < 3; i++) {
    const x = 3.63 + i * 1.03
    box(0xd86f4b, x, 0.59, 0.873, 1.04, 1.185, 1.31)
    box(i === 1 ? dark : 0xffbe62, x, 0.61, 1.553, 0.943, 0.96, 0.073)
    soft(vanilla, x, 0.951, 1.62, 0.49, 0.073, 0.083)
    if (i === 1) box(0x58445f, x, 0.536, 1.612, 0.78, 0.49, 0.043)
  }
  box(white, 4.665, 1.256, 0.873, 3.34, 0.166, 1.454)
  for (const z of [0.61, 1.178]) disc(dark, 4.665, 1.36, z, 0.251, 0.04, 0.251)
  put('tub', aqua, 3.59, 1.54, 0.86, 0.46, 0.4, 0.43)
  for (let i = 0; i < 5; i++)
    ball(
      i % 2 ? 0xff4246 : 0x8bcd34,
      3.59 + Math.cos(i * 1.29) * 0.19,
      1.731,
      0.86 + Math.sin(i * 1.29) * 0.19,
      0.18,
    )
  for (const s of [-1, 1])
    for (const end of [-1, 1]) disc(wood, table.x + s * 1.31, 0.56, table.z + end * 0.47, 0.103, 1.15, 0.103)
  soft(wood, table.x, 1.145, table.z, 3.67, 0.253, 1.57)
  box(0xffb55e, table.x, 1.245, table.z, 3.59, 0.11, 1.53)
  const menu = snacks()
  const animateDen = makeDen(home, put, menu.berry)
  Object.values(menu).forEach((food, i) => {
    const x = table.x + (i - 1.5) * 0.874
    disc(white, x, 1.321, table.z, 0.413, 0.062, 0.413)
    rim(mint, x, 1.36, table.z, 0.402, 0.39, 0.402)
    const plate = food.clone()
    plate.position.set(x, 1.37, table.z)
    plate.scale.setScalar(0.81)
    plate.rotation.y = -0.28
    const second = food.clone()
    food.userData.second = second
    home.add(plate, food, second)
  })
  // The mat marks the way back out.
  soft(aqua, 0, 0.035, 5.44, 2.95, 0.11, 1.03)
  for (const s of [-1, 1]) box(white, s * 0.204, 0.102, 5.49, 0.641, 0.04, 0.147, 0, s * 0.56)
  finish()
  const bubbles = new T.Group(),
    foam = new T.MeshStandardMaterial({ color: 0xbcefff, roughness: 0.26, transparent: true, opacity: 0.66 })
  for (let i = 0; i < 16; i++) bubbles.add(new T.Mesh(pieces.bead, foam))
  home.add(bubbles)
  function animate(player, t, darkness) {
    animateDen(player, t, darkness)
    quilt.visible = player.activity === 'sleep' && !sleepingBags(player)
    quilt.scale.y = 1 + 0.025 * Math.sin(t * 2.35)
    const pillow = bedFor(player)
    quilt.position.x = pillow.x
    sleep(player.activity === 'sleep', t, darkness, sleepingBags(player) ? { x: familyX, z: -3.2 } : pillow)
    music.visible = player.activity === 'piano'
    music.position.y = 0.23 * Math.sin(t * 7)
    for (const pane of panes) pane.material.opacity = darkness
    const snack = menu[player.activity]
    for (const food of Object.values(menu)) food.userData.second.visible = food.visible = snack === food
    if (snack) {
      snack.position.set(player.x, 0.99 + 0.13 * Math.cos(t * 14), player.z + 0.84)
      const second = snack.userData.second
      second.position.set(player.twin.x, snack.position.y, player.twin.z + 0.84)
      second.rotation.z = snack.rotation.z = 0.14 * Math.sin(t * 14)
      snack.scale.setScalar(Math.min(1.34, Math.max(0, player.finish - t) * 1.8))
      second.scale.copy(snack.scale)
    }
    bubbles.visible = player.activity === 'wash' || player.activity === 'flush'
    if (bubbles.visible) {
      const item = player.activity === 'wash' ? bath : loo
      bubbles.children.forEach((b, i) => {
        const u = (t * 0.93 + i * 0.16) % 1
        b.position.set(
          item.x + Math.sin(i * 7 + t) * 0.97,
          0.91 + u * 2.7,
          item.z + Math.cos(i * 7 + t) * 0.89,
        )
        b.scale.setScalar(0.174 * Math.sin(u * Math.PI))
      })
    }
  }
  return { home, animate }
}

// A soft star pattern behind the open dollhouse.
export function playroomBackdrop() {
  const canvas = document.createElement('canvas')
  canvas.width = 1536
  canvas.height = 1024
  const ctx = canvas.getContext('2d')
  const glow = ctx.createRadialGradient(768, 392, 92, 768, 457, 922)
  glow.addColorStop(0, '#ffecdc')
  glow.addColorStop(0.6, '#cfbcee')
  glow.addColorStop(1, '#998bd8')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, 1536, 1024)
  for (let i = 0; i < 178; i++) {
    const x = (i * 163.7) % 1536,
      y = (i * i * 197.3) % 1024
    const radius = 4 + (i % 5) * 2
    ctx.fillStyle = i % 3 ? '#fffdf369' : '#ffe6b997'
    ctx.beginPath()
    if (i % 4 === 0) ctx.arc(x, y, radius * 0.34, 0, Math.PI * 2)
    else {
      ctx.moveTo(x, y - radius * 1.3)
      for (const [a, b] of [
        [1, 0],
        [0, 1.3],
        [-1, 0],
        [0, -1.3],
      ])
        ctx.quadraticCurveTo(x, y, x + radius * a, y + radius * b)
    }
    ctx.fill()
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return map
}
