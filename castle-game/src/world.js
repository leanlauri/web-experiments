import { group, part, orb, rod, box, soft, leaf, bar, bake } from './models.js'

const wood = 0x8e4828,
  timber = 0x562b23,
  plank = 0xca7531,
  gold = 0xffbc28,
  ink = 0x302339,
  vanilla = 0xffe6a1,
  iron = 0x42435a
const stones = [0xa39ca3, 0x93929f, 0xb8acaa, 0xb1a6a4, 0xa9a5ae, 0x96939f]
const paving = [0xe9d2ab, 0xdac29f, 0xdcc9ad, 0xe7d0ac]
const shades = [0x75b71f, 0xa4db18, 0x66b727, 0x5ca525, 0x3f9129]
let seed
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const pick = (xs) => xs[Math.floor(rand() * xs.length)]
function plant(p, x, y, z, size) {
  const count = 3 + Math.floor(rand() * 3)
  for (let i = 0; i < count; i++) {
    leaf(p, pick(shades), x, y, z, 0.37 * size, (0.65 + rand() * 0.65) * size, size).rotation.z =
      (i / (count - 1) - 0.5) * 2
  }
}
function flower(p, x, y, z, size, c) {
  rod(p, 0x4a8723, x, y + 0.5 * size, z, 0.02, size, 0.02)
  for (let j = 0; j < 5; j++) {
    const a = (2 * Math.PI * j) / 5
    orb(
      p,
      c,
      x + Math.sin(a) * size * 0.29,
      y + size + Math.cos(a) * size * 0.29,
      z,
      size * 0.184,
      size * 0.187,
      size * 0.113,
    )
  }
  orb(p, gold, x, y + size, z + 0.046, size * 0.183)
}
function bush(p, x, y, z, r) {
  for (let i = 0; i < 8; i++) {
    const a = rand() * 6.28,
      f = r * (0.33 + 0.28 * rand())
    orb(
      p,
      pick([0x42862a, 0x60af20, 0x71b228, 0x37872a]),
      x + Math.sin(a) * r * 0.7,
      y + r * rand() * 0.51,
      z + Math.cos(a) * r * 0.51,
      f,
      f * 0.93,
      f,
    )
  }
  plant(p, x - r * 0.34, y, z + r * 0.69, r * 0.58)
}
function ivy(p, x, y, z, h) {
  for (let i = 0; i < h; i += 0.14) {
    const t = i / h
    const u = x + 0.08 * Math.sin(i * 6)
    for (const s of [-1, 1]) {
      const r = (0.29 + rand() * 0.06) * (1 - t * 0.58)
      leaf(
        p,
        pick([0x337829, 0x5d9c25, 0x82be2a, 0x529320]),
        u,
        y - i,
        z - 0.02 * t,
        r * 0.853,
        r,
        r * 0.44,
      ).rotation.z = s * (2.01 + rand() * 0.53)
    }
  }
}
function turf(p, a, b, y, z, depth, thick) {
  // Green lip overhanging the masonry, with clustered blades and trailing leaves.
  box(p, 0x4a842b, (a + b) / 2, y - 0.197, z - depth / 2, b - a + 0.11, 0.306, depth)
  box(p, 0x8ccc23, (a + b) / 2, y - 0.088, z - depth / 2 + 0.043, b - a + 0.15, 0.222, depth)
  for (let x = a + 0.07; x < b; x += 0.19 + rand() * 0.2) {
    const r = 0.125 + rand() * 0.159
    orb(p, pick([0x74af18, 0x74b518, 0x8ccc23, 0x82c41b]), x, y - 0.158, z + 0.022, r * 1.22, r, r * 0.44)
    if (rand() < 0.43) plant(p, x, y - 0.016, z - 0.064, 0.09 + rand() * 0.152)
    if (rand() < 0.25) plant(p, x, y, z - depth + 0.385, 0.22 + rand() * 0.25)
    if (rand() < 0.16)
      flower(p, x, y, z - depth + 0.397, 0.185 + rand() * 0.188, pick([0xfffaf3, 0xffdb12, 0xff7634]))
    if (thick && rand() < 0.134) ivy(p, x, y - 0.16, z + 0.105, 0.37 + rand() * 0.91)
  }
}
function ground(scene, end) {
  for (let a = -4; a < end + 4; a += 6) {
    const p = group(scene, a)
    box(p, 0x412d3c, 3, -3, -0.56, 6.1, 5.6, 2.77)
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 5; j++) {
        const c = pick([0x80504a, 0x684343, 0x825448, 0x74433b, 0x75463b, 0x67413c])
        box(
          p,
          c,
          j * 1.2 + (i % 2 ? 0.61 : 0),
          -0.616 - i * 0.71,
          0.606 + rand() * 0.059,
          1.207,
          0.715,
          0.736,
        )
      }
    turf(p, 0, 6, 0, 1.06, 3.8, true)
    for (let i = 0; i < 4; i++) {
      const x = rand() * 6
      bush(p, x, -0.18, -2.36, 0.6 + rand() * 0.66)
      plant(p, x, 0, -0.8, 0.22 + rand() * 0.29)
      for (let j = 0; j < 3; j++)
        flower(p, x + rand() * 0.64, 0, -0.726, 0.166 + rand() * 0.235, pick([0xfffaf3, 0xffdb12, 0xff8944]))
    }
    bake(p, (v) => Math.min(1, Math.max(0.24, 1.08 + v.y * 0.37)))
  }
}
function windowArch(p, x, y, z, w, h, lit = false) {
  part(p, 'arch', 0x776a72, x, y - 0.047, z, w + 0.14, h + 0.158, 0.173)
  part(p, 'arch', lit ? 0xffbe3e : 0x393246, x, y, z + 0.09, w, h, 0.102)
  for (const s of [-1, 1])
    box(p, 0xd4c0aa, x + (s * (w + 0.15)) / 2, y + h * 0.286, z + 0.117, 0.148, h * 0.659, 0.22)
  for (let i = -3; i < 4; i++) {
    const a = i * 0.455
    box(
      p,
      i === 0 ? 0xf6e2bf : 0xd9c5b0,
      x + Math.sin(a) * (w * 0.5 + 0.068),
      y + h * 0.61 + Math.cos(a) * (h * 0.4 + 0.042),
      z + 0.129,
      w * 0.277,
      0.203,
      0.241,
    ).rotation.z = -a
  }
  box(p, 0xd2c3b9, x, y, z + 0.108, w + 0.476, 0.138, 0.371)
  if (lit) {
    box(p, timber, x, y + h * 0.47, z + 0.166, 0.055, h, 0.055)
    box(p, timber, x, y + h * 0.5, z + 0.168, w, 0.062, 0.059)
  }
}
function flag(p, x, y, z, c) {
  rod(p, wood, x, y + 0.68, z, 0.043, 1.38, 0.043)
  orb(p, gold, x, y + 1.414, z, 0.1)
  part(p, 'roof', c, x + 0.037, y + 1.006, z, 0.617, 1.163, 0.066).rotation.z = -1.52
  part(p, 'roof', c, x + 0.067, y + 0.925, z, 0.507, 0.98, 0.054).rotation.z = -1.83
}
function banner(p, x, y, z, c, size = 1) {
  const g = group(p, x, y, z)
  g.scale.setScalar(size)
  part(g, 'banner', gold, 0, 0, 0, 1.245, 2.116, 1)
  part(g, 'banner', c, 0, 0, 0.026, 1.133, 2.024, 1)
  part(g, 'crown', gold, 0, -0.986, 0.055, 0.736, 0.736, 0.39)
  box(g, gold, 0, -1.207, 0.058, 0.616, 0.059, 0.046)
  for (const s of [-1, 0, 1]) orb(g, gold, s * 0.376, -0.715 + (s === 0 ? 0.1 : 0), 0.067, 0.05)
  box(g, wood, 0, 0.02, 0.065, 1.56, 0.082, 0.14)
  for (const s of [-1, 1]) orb(g, gold, s * 0.78, 0.02, 0.07, 0.092)
}

function tower(scene, x, h, r, c, roof) {
  const p = group(scene, x, 0, -4.74)
  const rows = Math.ceil((h + 0.71) / 0.55),
    n = 12,
    length = 2 * r * Math.tan(Math.PI / n)
  rod(p, 0x746e80, 0, h / 2 - 0.35, 0, r - 0.066, h + 0.5, r - 0.066)
  for (let i = 0; i < rows; i++) {
    for (let j = -4; j <= 4; j++) {
      const a = ((j + 0.5 * (i % 2)) * Math.PI * 2) / n
      const tile = box(
        p,
        pick(stones),
        Math.sin(a) * r,
        h - 0.282 - i * 0.55,
        Math.cos(a) * r,
        length + 0.012,
        0.555,
        0.33 + rand() * 0.045,
      )
      tile.rotation.y = a
    }
  }
  rod(p, 0x897d83, 0, h - 0.105, 0, r + 0.342, 0.288, r + 0.342)
  rod(p, 0xd7c8b3, 0, h + 0.053, 0, r + 0.37, 0.278, r + 0.37)
  for (let j = 0; j < n; j++) {
    const a = (j * Math.PI * 2) / n
    box(p, pick(paving), Math.sin(a) * r, h + 0.431, Math.cos(a) * r, length * 0.75, 0.67, 0.514).rotation.y =
      a
  }
  if (roof) {
    const tiles = roof === 1 ? [0x273c81, 0x354da4, 0x2d53a6] : [0x46205e, 0x672c94, 0x79359b]
    for (let i = 0; i < 5; i++) {
      const radius = (r + 0.56) * (1 - i * 0.2)
      part(p, 'tip', tiles[i % 3], 0, h + 0.527 + (5 - i) * 0.309, 0, radius, (5 - i) * 0.706, radius)
      h += 0.704
    }
    orb(p, gold, 0, h + 0.519, 0, 0.147)
    flag(p, 0, h + 0.469, 0, c)
    h -= 3.52
  } else flag(p, 0, h + 0.42, 0, c)
  banner(p, 0, h - 0.141, r + 0.267, c, 1.07)
  for (let y = h - 4.25; y > 0.5; y -= 3.65) windowArch(p, 0, y, r + 0.162, 0.534, 1.22)
  for (const s of [-1, 1]) ivy(p, s * 0.98, h - 0.175, r - 0.01, 1.12 + rand())
  bake(p, (v) => 0.78 + 0.17 * Math.min(1, v.y / h))
}
function fortress(scene, l, index, c) {
  for (let i = 0; i < l.walls.length; i++) {
    const [a, b, h] = l.walls[i],
      next = l.walls[i + 1]?.[2] || h
    const p = group(scene, a - 0.35, 0, -5.066)
    const w = (l.walls[i + 1]?.[0] || b + 2) - a + 0.04
    const top = Math.max(h, next * 0.71) + 0.876,
      count = Math.round(w / 1.04)
    box(p, 0x837f90, w / 2, top / 2 - 0.32, 0, w, top + 0.563, 1.16)
    for (let j = 0; j < count; j++) {
      const x = ((j + 0.5) * w) / count
      box(p, pick(stones), x, top + 0.176, 0.36, 0.698, 0.794, 0.759)
      for (let y = top - 0.49; y > -0.65; y -= 0.57) box(p, pick(stones), x, y, 0.557, w / count, 0.57, 0.204)
    }
    box(p, 0xd6c6b3, w / 2, top - 0.176, 0.657, w + 0.084, 0.221, 0.473)
    bake(p, 0.825)
    if (i % 2 === 1 || i === l.walls.length - 1)
      tower(
        scene,
        (a + b) / 2 + 0.36,
        h + 2.55 + (i % 3) * 0.33,
        1.665,
        c,
        i === l.walls.length - 1 || i % 4 === 1 ? index : 0,
      )
  }
  for (const [a, b, h] of l.walls) {
    const p = group(scene, a)
    const w = b - a,
      n = Math.round(w / 0.98),
      height = 0.556
    box(p, 0x564f62, w / 2, h / 2 - 0.537, 0, w - 0.048, h + 0.338, 1.698)
    for (let j = 0; j * height < h + 0.4; j++) {
      const off = (j % 2) * 0.5
      for (let i = 0; i < n + off; i++) {
        const left = Math.max(i - off, 0),
          right = Math.min(i + 1 - off, n)
        box(
          p,
          pick(stones),
          ((left + right) * w) / n / 2,
          h - 0.671 - j * height,
          0.028 + rand() * 0.047,
          ((right - left) * w) / n + 0.003,
          height,
          1.733,
        )
      }
    }
    box(p, 0x766473, w / 2, h - 0.436, 0, w + 0.124, 0.139, 1.92)
    for (let j = 0; j < n; j++)
      box(p, pick(paving), ((j + 0.5) * w) / n, h - 0.272, 0, w / n + 0.006, 0.372, 2.066)
    turf(p, 0, w, h, 1.083, 2.19, false)
    for (let x = 0.275; x < w; x += 1.28 + rand()) ivy(p, x, h - 0.18, 1.151, 0.68 + rand() * 1.085)
    if (h >= 3.9) banner(p, w * 0.54, h - 0.627, 1.096, c, 0.96)
    if (h > 6.2) windowArch(p, w / 2, h - 5.3, 0.954, 0.72, 1.424, true)
    bake(p, (v) => Math.max(0.56, Math.min(1, 0.63 + v.y * 0.252)))
  }
  for (const [a, b, y] of l.bridges) {
    const p = group(scene, a, y),
      w = b - a,
      n = Math.round(w / 0.43)
    for (let j = 0; j < n; j++)
      box(p, pick([0xbe7231, 0xd58543, 0xe49249]), ((j + 0.5) * w) / n, -0.104, 0, w / n, 0.212, 1.61)
    box(p, timber, w / 2, -0.311, 0.52, w, 0.236, 0.297)
    for (const x of [0.3, w - 0.3]) {
      box(p, wood, x, -0.13, -0.69, 0.186, 1.65, 0.18)
      orb(p, gold, x, -0.304, 0.679, 0.069)
    }
    bake(p)
  }
  for (const [x, y, top] of l.ropes) {
    const p = group(scene, x, y, -0.248),
      h = top - y
    box(p, timber, 0.49, h + 0.145, -0.321, 1.58, 0.22, 0.38)
    rod(p, 0x874624, 0, h / 2 + 0.173, 0, 0.078, h + 0.206, 0.078)
    for (let i = 0.171; i < h + 0.27; i += 0.115) {
      rod(p, 0xf5bd69, 0, i, 0, 0.087, 0.094, 0.084).rotation.z = -0.31
    }
    for (let i = 0.23; i < h; i += 0.744) orb(p, 0xd78b3f, 0, i, 0, 0.125, 0.133, 0.125)
    for (let i = -1; i <= 1; i++)
      rod(p, 0xecac48, i * 0.085, h + 0.146, -0.303, 0.249, 0.087, 0.191).rotation.z = 1.57
    bake(p)
  }
  const [x, y] = l.gate
  const p = group(scene, x, y, -0.986)
  if (index === 2) {
    soft(p, gold, 0, 1.466, 0, 2.104, 3.047, 0.54)
    soft(p, c, 0, 1.445, 0.313, 1.815, 2.77, 0.364)
    box(p, gold, 0, 0.436, 0.703, 2.063, 0.732, 0.97)
    soft(p, c, 0, 0.766, 0.819, 1.862, 0.343, 0.9)
    for (const s of [-1, 1]) {
      rod(p, gold, s * 0.937, 0.593, 0.995, 0.126, 1.212, 0.126)
      orb(p, gold, s * 0.937, 1.24, 0.995, 0.214)
    }
  } else {
    windowArch(p, 0, 0, 0, 1.962, 2.754)
    for (let i = -3; i <= 3; i++) box(p, wood, i * 0.259, 0.807, 0.168, 0.228, 1.581, 0.1)
    for (const h of [0.223, 1.385]) box(p, timber, 0, h, 0.232, 1.81, 0.135, 0.099)
    for (const s of [-1, 1]) orb(p, gold, s * 0.165, 0.87, 0.244, 0.092)
  }
  part(p, 'crown', gold, 0, 2.17, 0.544, 0.975, 0.975, 0.515)
  bake(p)
}

function cottage(scene) {
  const p = group(scene, 1.713, 0, -1.37)
  p.rotation.y = 0.262
  box(p, 0xffce81, 0, 1.237, -1.064, 3.95, 2.693, 2.49)
  part(p, 'roof', 0xffda8c, 0, 2.457, -1.066, 4, 1.893, 2.49)
  for (const x of [-1.884, -0.465, 1.791]) {
    box(p, timber, x, 1.264, 0.246, 0.205, 2.686, 0.26)
    box(p, wood, x, 1.339, 0.313, 0.144, 2.44, 0.2)
  }
  for (const y of [0.24, 2.379]) box(p, wood, 0, y, 0.28, 4.031, 0.235, 0.252)
  for (let i = 0; i < 5; i++) box(p, pick(stones), i * 0.796 - 1.602, 0.072, 0.288, 0.796, 0.407, 0.311)
  for (const s of [-1, 1]) {
    const roof = group(p, 0, 4.475)
    roof.rotation.z = -s * 0.738
    box(roof, timber, s * 1.683, -0.131, -0.984, 3.764, 0.305, 3.566)
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 8; j++) {
        const tile = box(
          roof,
          pick([0xce381b, 0xd8421b, 0xe54e21, 0xc73114, 0xea6829]),
          s * (0.237 + i * 0.45),
          0.073,
          -2.571 + j * 0.452,
          0.609,
          0.17,
          0.464,
        )
        tile.rotation.z = s * 0.163
      }
    box(roof, wood, s * 1.764, -0.086, 0.86, 3.819, 0.31, 0.246)
    box(roof, plank, s * 1.764, 0.044, 0.951, 3.921, 0.089, 0.118)
    for (const u of [0.316, 1.99, 3.375]) orb(roof, timber, s * u, -0.09, 0.996, 0.065)
    bar(p, wood, s * 0.323, 2.42, s * 1.416, 3.119, 0.286, 0.136)
  }
  for (let i = 0; i < 6; i++)
    rod(p, 0xe45021, 0, 4.564, 0.771 - i * 0.633, 0.175, 0.633, 0.175).rotation.x = 1.57
  for (let i = 0; i < 5; i++) box(p, pick(stones), -1.29, 3.65 + i * 0.263, -1.186, 0.681, 0.267, 0.646)
  box(p, timber, -1.29, 4.981, -1.186, 0.784, 0.168, 0.749)
  box(p, 0xb75830, -1.29, 5.094, -1.186, 0.932, 0.198, 0.828)
  part(p, 'arch', timber, 0.488, 0.025, 0.401, 1.584, 2.26, 0.267)
  part(p, 'arch', plank, 0.488, 0.025, 0.562, 1.307, 2.07, 0.134)
  for (let i = -2; i <= 2; i++) box(p, wood, 0.488 + i * 0.239, 0.751, 0.635, 0.019, 1.468, 0.012)
  for (const h of [0.308, 1.346]) box(p, timber, 0.481, h, 0.647, 1.309, 0.119, 0.076)
  orb(p, gold, 0.946, 0.83, 0.732, 0.084)
  rod(p, timber, 0.484, 1.742, 0.668, 0.275, 0.058, 0.275).rotation.x = 1.57
  rod(p, 0xffdf62, 0.484, 1.742, 0.715, 0.199, 0.051, 0.199).rotation.x = 1.57
  for (const r of [-0.79, 0.79]) box(p, timber, 0.484, 1.742, 0.745, 0.045, 0.428, 0.059).rotation.z = r
  windowArch(p, -1.187, 0.792, 0.339, 0.801, 1.08, true)
  box(p, wood, -1.2, 0.62, 0.617, 1.206, 0.262, 0.527)
  for (let i = 0; i < 6; i++) {
    plant(p, -1.644 + i * 0.186, 0.746, 0.669, 0.28)
    flower(p, -1.644 + i * 0.186, 0.746, 0.738, 0.24 + rand() * 0.126, i % 2 ? 0xff5264 : 0xffe640)
  }
  // Forged hammer emblem and suspended shop sign.
  rod(p, timber, 0, 3.161, 0.391, 0.638, 0.186, 0.638).rotation.x = 1.57
  rod(p, 0x503142, 0, 3.161, 0.476, 0.538, 0.119, 0.538).rotation.x = 1.57
  part(p, 'rim', gold, 0, 3.161, 0.572, 0.563).rotation.x = 1.57
  const hammer = group(p, 0, 3.161, 0.62)
  hammer.rotation.z = -0.685
  box(hammer, plank, 0, -0.098, 0, 0.121, 0.602, 0.119)
  box(hammer, 0xe4eeff, 0, 0.212, 0, 0.632, 0.247, 0.161)
  box(hammer, iron, 0, 0.219, 0.009, 0.194, 0.278, 0.175)
  box(p, wood, 2.191, 2.125, 0.318, 1.387, 0.136, 0.161)
  for (const x of [2.171, 2.584]) rod(p, timber, x, 1.909, 0.333, 0.028, 0.39, 0.028)
  box(p, 0x673222, 2.389, 1.531, 0.319, 0.963, 0.696, 0.149)
  box(p, plank, 2.389, 1.531, 0.396, 0.848, 0.557, 0.083)
  box(p, iron, 2.39, 1.521, 0.47, 0.304, 0.283, 0.073)
  box(p, iron, 2.39, 1.67, 0.47, 0.599, 0.107, 0.079)
  box(p, iron, 2.39, 1.362, 0.47, 0.482, 0.078, 0.079)
  bush(p, 1.822, 0.014, 0.616, 0.525)
  bush(p, -1.999, 0.004, 0.605, 0.556)
  bake(p, (v) => Math.min(1, 0.68 + v.y * 0.337))
  const tree = group(scene, -0.642, 0, -3.78)
  rod(tree, timber, 0, 2, 0, 0.437, 4, 0.411)
  for (let i = 0; i < 19; i++)
    bush(tree, rand() * 3 - 1.5, 3.3 + rand() * 2.2, -rand(), 0.816 + rand() * 0.877)
  bake(tree)
}

function trap(scene, [x, y]) {
  const p = group(scene, x, y, -0.23)
  rod(p, wood, 0, 0.484, 0, 0.16, 0.99, 0.151)
  part(p, 'fork', plank, 0, 0.628, 0, 1.15)
  for (const s of [-1, 1]) {
    rod(p, gold, s * 0.621, 1.597, 0, 0.154, 0.242, 0.154)
    bar(p, ink, 0, 1.09, s * 0.61, 1.581, 0.062, 0.079)
  }
  soft(p, 0xb32325, 0, 1.151, 0.111, 0.454, 0.31, 0.271)
  box(p, timber, -1.213, 0.483, 0.087, 0.118, 0.913, 0.139)
  box(p, 0xb3292a, -1.213, 0.847, 0.114, 0.749, 0.701, 0.146).rotation.z = 0.101
  orb(p, vanilla, -1.213, 0.926, 0.206, 0.238, 0.205, 0.048)
  box(p, vanilla, -1.213, 0.741, 0.214, 0.242, 0.161, 0.044)
  for (const s of [-1, 1]) orb(p, ink, -1.213 + s * 0.099, 0.916, 0.253, 0.057)
  bake(p)
  const sewer = group(scene, x + 11, y - 11, 0)
  box(sewer, 0x312837, 0, -2.466, 0.1, 37, 4.036, 5)
  for (let i = 0; i < 28; i++) {
    const u = rand() * 24 - 12
    orb(sewer, pick([0x68351a, 0x9d5427, 0x713619]), u, -0.425, rand() - 0.45, 1.47, 0.823, 0.942)
  }
  for (let i = 0; i < 4; i++) {
    orb(sewer, 0x864218, i * 0.077, i * 0.38 - 0.26, -0.146, 1.973 - i * 0.436, 0.54, 1.1 - i * 0.141)
    orb(
      sewer,
      0x874624,
      -1.28 - i * 0.07,
      i * 0.37 - 0.18,
      0.672,
      1.226 - i * 0.265,
      0.388,
      0.686 - i * 0.116,
    )
  }
  part(sewer, 'tail', 0x874624, -1.52, 0.864, 0.725, 1.5, 0.74, 1.45)
  for (const s of [-1, 1]) {
    const fly = group(sewer, s * 1.6, 1.85 + s * 0.23, 0.66)
    orb(fly, ink, 0, 0, 0, 0.113, 0.087, 0.08)
    for (const dir of [-1, 1])
      orb(fly, 0xafbfd8, dir * 0.086, 0.1, 0, 0.062, 0.1, 0.036).rotation.z = -dir * 0.58
  }
  bake(sewer)
  return sewer
}
export function buildWorld(scene, l, index) {
  seed = 1947 + index
  ground(scene, l.end)
  cottage(scene)
  fortress(scene, l, index, [0xcc1731, 0x3d4cda, 0x8a20c7][index])
  return l.trap ? trap(scene, l.trap) : null
}
