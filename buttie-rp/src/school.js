import { t as localText } from './language.js'
import * as T from 'three'
import { roomBuilder } from './interior.js'
import { schoolZ } from './trails.js'
import { ball, pieces } from './toys.js'

const vanilla = 0xfff3ce,
  gold = 0xffc42c,
  honey = 0xe99143,
  wood = 0x9a533a,
  red = 0xf44858,
  teal = 0x1d9696,
  mint = 0x70e2ca,
  sky = 0x76dffc,
  ink = 0x51304d,
  green = 0x68bb5d,
  pink = 0xfa91b7
const paints = [red, gold, mint, sky, 0xb38bf6, pink]

// The signs and chalk drawings sit on the front faces of the wooden frames.
function lettering(group, x, y, z, w, h, draw) {
  const sheet = document.createElement('canvas')
  sheet.width = 1024
  sheet.height = Math.round((sheet.width * h) / w)
  const ctx = sheet.getContext('2d')
  ctx.scale(sheet.width / w, sheet.height / h)
  ctx.translate(w / 2, h / 2)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.lineCap = ctx.lineJoin = 'round'
  draw(ctx)
  const map = new T.CanvasTexture(sheet)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const face = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  )
  face.position.set(x, y, z)
  group.add(face)
  return () => {
    ctx.clearRect(-w / 2, -h / 2, w, h)
    draw(ctx)
    map.needsUpdate = true
  }
}

function clock(put, x, y, z, r) {
  put('disc', wood, x, y, z, r, 0.14, r, Math.PI / 2)
  put('disc', vanilla, x, y, z + 0.07, r * 0.86, 0.052, r * 0.86, Math.PI / 2)
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    put('bead', teal, x + 0.698 * r * Math.sin(a), y + 0.698 * r * Math.cos(a), z + 0.105, 0.043 * r)
  }
  for (const [a, d] of [
    [-1.05, 0.41],
    [0.59, 0.58],
  ]) {
    put(
      'panel',
      ink,
      x + (Math.sin(a) * r * d) / 2,
      y + (Math.cos(a) * r * d) / 2,
      z + 0.113,
      0.083 * r,
      d * r,
      0.036,
      0,
      0,
      -a,
    )
  }
  put('bead', red, x, y, z + 0.15, 0.11 * r)
}

export function schoolhouse(parent, animate) {
  const house = new T.Group()
  house.position.z = schoolZ
  parent.add(house)
  const { put, finish } = roomBuilder(house)
  const plank = (...args) => put('panel', ...args)
  const soft = (...args) => put('cushion', ...args)
  const orb = (...args) => put('bead', ...args)
  // Butter-yellow timber siding and a cherry roof, with a bell over the ridge.
  plank(0xffc054, 0, 1.93, 0, 8.36, 3.86, 4.4)
  put('schoolGable', 0xffd675, 0, 3.77, 0, 8.36, 2.1, 4.38)
  for (let i = 0; i < 10; i++)
    plank(i % 2 ? 0xffce66 : 0xffd471, 0, 0.19 + i * 0.382, 2.206, 8.12, 0.37, 0.08)
  soft(wood, 0, 0.19, 0, 8.56, 0.39, 4.55)
  for (const s of [-1, 1]) {
    plank(vanilla, 4.06 * s, 1.98, 2.25, 0.27, 3.68, 0.22)
    const slope = -s * 0.461
    plank(0xc6394c, s * 2.35, 4.8, 0, 5.46, 0.32, 5.68, 0, 0, slope)
    for (let i = 0; i < 12; i++) {
      soft(i % 2 ? 0xff5d59 : red, s * 2.35, 4.96, -2.62 + i * 0.475, 5.46, 0.36, 0.495, 0, 0, slope)
    }
    plank(vanilla, s * 2.35, 4.71, 2.893, 5.4, 0.224, 0.18, 0, 0, slope)
    soft(vanilla, s * 2.35, 4.73, -2.89, 5.4, 0.224, 0.18, 0, 0, slope)
    // Rounded windows with shutters, flower boxes and six little daisies.
    const x = 2.78 * s
    for (const a of [-1, 1]) {
      soft(teal, x + a * 1.04, 2, 2.32, 0.42, 1.85, 0.13)
      for (let j = 0; j < 6; j++) soft(mint, x + a * 1.04, 1.33 + 0.26 * j, 2.406, 0.31, 0.112, 0.08)
    }
    soft(vanilla, x, 2.01, 2.31, 1.88, 2.17, 0.18)
    soft(0x429bb9, x, 2.02, 2.398, 1.63, 1.94, 0.104)
    for (const u of [-1, 1])
      for (const v of [-1, 1])
        soft(v === 1 ? sky : 0x9aeaf5, x + u * 0.387, 2.02 + v * 0.464, 2.458, 0.721, 0.866, 0.056)
    plank(vanilla, x, 2.02, 2.507, 0.117, 1.96, 0.07)
    plank(vanilla, x, 2.02, 2.507, 1.69, 0.112, 0.07)
    soft(red, x, 0.901, 2.58, 2.06, 0.412, 0.57)
    soft(vanilla, x, 1.078, 2.58, 2.16, 0.113, 0.612)
    for (let j = -1; j <= 1; j++) {
      const dx = x + j * 0.615,
        y = j ? 1.32 : 1.55
      orb(green, dx, 1.157, 2.612, 0.398, 0.197, 0.198)
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3
        orb(j ? vanilla : pink, dx + 0.138 * Math.cos(a), y + 0.138 * Math.sin(a), 2.749, 0.106)
      }
      orb(gold, dx, y, 2.839, 0.104)
    }
    for (const z of [-0.73, 0.73]) plank(vanilla, s * 0.669, 6.876, z + 1.414, 0.19, 1.78, 0.19)
  }
  clock(put, 0, 4.571, 2.265, 0.711)
  plank(honey, 0, 6.178, 1.414, 1.94, 0.361, 1.96)
  plank(red, 0, 7.76, 1.414, 1.948, 0.275, 2.08)
  put('schoolGable', red, 0, 7.853, 1.414, 1.88, 0.6, 1.93)
  orb(gold, 0, 8.473, 1.414, 0.171)
  const bell = new T.Group()
  bell.position.set(0, 7.627, 1.55)
  house.add(bell)
  const brass = new T.Mesh(pieces.schoolBell, new T.MeshStandardMaterial({ color: gold, roughness: 0.36 }))
  brass.position.y = -0.898
  bell.add(brass)
  ball(bell, wood, 0, -0.947, 0, 0.119)
  animate.push((t, frame) => {
    const ringing = frame.players.some((p) => p.outing?.kind === 'ring')
    bell.rotation.z = ringing ? Math.sin(frame.time * 9) * 0.89 : Math.sin(t * 3) * 0.08
  })

  put('schoolDoor', wood, 0, 0, 2.33, 2.78, 3.117, 0.24)
  put('schoolDoor', vanilla, 0, 0, 2.472, 2.57, 3.014, 0.152)
  put('schoolDoor', teal, 0, 0, 2.559, 2.302, 2.85, 0.128)
  for (const s of [-1, 1]) {
    soft(mint, s * 0.554, 0.916, 2.64, 0.927, 1.18, 0.074)
    orb(gold, s * 0.201, 1.355, 2.749, 0.129)
  }
  put('disc', vanilla, 0, 2.13, 2.669, 0.497, 0.09, 0.497, Math.PI / 2)
  put('disc', sky, 0, 2.13, 2.725, 0.406, 0.064, 0.406, Math.PI / 2)
  put('star', gold, 0, 2.132, 2.782, 0.574)
  soft(wood, 0, 3.402, 2.574, 3.932, 0.881, 0.31)
  soft(vanilla, 0, 3.415, 2.735, 3.779, 0.733, 0.093)
  const redrawSign = lettering(house, 0, 3.392, 2.793, 3.67, 0.72, (ctx) => {
    ctx.font = '0.51px "Lilita One",sans-serif'
    ctx.fillStyle = '#704336'
    ctx.fillText(localText('Forest School'), 0, 0, 3.36)
  })
  window.addEventListener('buttie-language', redrawSign)
  for (let j = 0; j < 2; j++)
    soft(
      j ? 0xcc8146 : 0xf6b158,
      0,
      0.088 + j * 0.093,
      2.98 - j * 0.233,
      3.19 - j * 0.354,
      0.169,
      1.15 - j * 0.427,
    )
  finish()
  return house
}

function chalkboard(room, put) {
  put('panel', wood, 0, 1.91, -3.56, 6.99, 3.98, 0.27)
  put('panel', honey, 0, 1.91, -3.421, 6.88, 3.86, 0.099)
  put('panel', 0x1a665f, 0, 1.91, -3.37, 6.57, 3.59, 0.08)
  put('cushion', wood, 0, 0.106, -3.25, 7.23, 0.155, 0.44)
  for (const s of [-1, 1]) {
    put('panel', s > 0 ? vanilla : gold, 2.77 * s, 0.21, -3.15, 0.266, 0.069, 0.067, 0, s * 0.18)
    put('panel', s > 0 ? pink : sky, 2.37 * s, 0.21, -3.15, 0.305, 0.069, 0.067, 0, -s * 0.1)
  }
  lettering(room, 0, 1.91, -3.32, 6.53, 3.56, (ctx) => {
    const pastel = ['#ff98ba', '#ffd968', '#a1f5ee', '#a8ccff', '#cdb2ff']
    ctx.font = '0.68px "Lilita One",sans-serif'
    for (const s of [-1, 1]) {
      const letters = s < 0 ? 'ABC' : '123'
      for (let j = 0; j < 3; j++) {
        ctx.save()
        ctx.translate(s * 2.08 + (j - 1) * 0.63, -0.844 + Math.sin(j * 3.8) * 0.081)
        ctx.rotate(Math.sin(j * 7 + s) * 0.134)
        ctx.fillStyle = pastel[(j + (s < 0 ? 0 : 2)) % 5]
        ctx.fillText(letters[j], 0, 0)
        ctx.restore()
      }
    }
    function arc(x, y, r, from, to, c, width) {
      ctx.beginPath()
      ctx.lineWidth = width
      ctx.strokeStyle = c
      ctx.arc(x, y, r, from, to)
      ctx.stroke()
    }
    for (const [i, c] of pastel.entries()) arc(0, -0.5, 0.758 - 0.108 * i, Math.PI, Math.PI * 2, c, 0.085)
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++)
        arc(s * 0.562 + 0.18 * s * i, -0.48, i === 1 ? 0.15 : 0.102, Math.PI, 2 * Math.PI, '#fff9e9', 0.046)
      arc(2.63 * s, 0.432, 0.343, 0, Math.PI * 2, '#ffec9f', 0.043)
      arc(2.63 * s, 0.426, 0.17, 0.37, Math.PI - 0.37, '#ffec9f', 0.039)
      for (const side of [-1, 1]) arc(2.63 * s + side * 0.112, 0.368, 0.022, 0, Math.PI * 2, '#ffec9f', 0.038)
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4
        ctx.beginPath()
        ctx.moveTo(2.63 * s + 0.44 * Math.cos(a), 0.432 + 0.44 * Math.sin(a))
        ctx.lineTo(2.63 * s + 0.566 * Math.cos(a), 0.432 + 0.566 * Math.sin(a))
        ctx.stroke()
      }
    }
  })
}

export function classroom(room, wallsOnly = false) {
  const { put, finish } = roomBuilder(room)
  const soft = (...args) => put('cushion', ...args)
  const orb = (...args) => put('bead', ...args)
  const plank = (...args) => put('panel', ...args)
  // Two sunny windows, a slate, and paper flags strung across the classroom.
  plank(0xffdfaa, 0, 1.68, -4.05, 30, 17, 0.31)
  for (let i = -21; i <= 21; i++) soft(i % 2 ? mint : 0x9fe0c3, i * 0.57, -1.16, -3.834, 0.566, 2.09, 0.15)
  plank(teal, 0, -0.11, -3.805, 25, 0.135, 0.22)
  chalkboard(room, put)
  clock(put, 0, 4.811, -3.68, 0.667)
  for (const s of [-1, 1]) {
    const x = 5.417 * s
    plank(wood, x, 1.98, -3.77, 3.26, 4.5, 0.18)
    soft(vanilla, x, 1.98, -3.655, 3.142, 4.4, 0.17)
    plank(sky, x, 1.98, -3.56, 2.884, 4.139, 0.064)
    for (let i = 0; i < 4; i++) {
      orb(0xfffcf4, x - 0.64 + i * 0.317, 2.79 + 0.18 * Math.cos(2.4 * i), -3.484, 0.456, 0.303, 0.085)
      orb(
        i % 2 ? green : 0x9bd870,
        x - 1.08 + i * 0.76,
        0.94 + 0.3 * Math.sin(i * 3.66),
        -3.456,
        0.745,
        0.951,
        0.086,
      )
    }
    plank(vanilla, x, 1.963, -3.337, 0.117, 4.165, 0.149)
    plank(vanilla, x, 1.952, -3.339, 3.02, 0.129, 0.164)
    soft(honey, x, 0, -3.32, 3.53, 0.183, 0.71)
    for (let i = 0; i < 11; i++) {
      const a = (i * Math.PI) / 10,
        px = (0.872 + i * 0.64) * s,
        py = 5.18 - 0.87 * Math.sin(a)
      plank(wood, px, py, -3.149, 0.705, 0.04, 0.044, 0, 0, -s * 0.4 * Math.cos(a))
      put(
        'pennant',
        paints[(i + (s > 0 ? 2 : 0)) % paints.length],
        px,
        py - 0.195,
        -3.13,
        0.58,
        0.68,
        1,
        0,
        0,
        -s * 0.36 * Math.cos(a),
      )
    }
  }
  if (wallsOnly) return finish()
  // The desk top is y=0, so the toys can land directly on it.
  plank(wood, 0, -1.687, -0.08, 13, 3.072, 2.41)
  plank(0xffbf73, 0, -0.157, 0, 13.4, 0.304, 3.16)
  plank(honey, 0, -0.284, 0, 13.3, 0.152, 3.11)
  for (let i = 0; i < 3; i++) {
    const y = 0.113 + i * 0.227,
      x = -3.27 + i * 0.088,
      a = Math.sin(i * 4.4) * 0.118
    soft([red, mint, 0x8966ce][i], x, y, -0.37, 1.524, 0.221, 1.083, 0, a)
    plank(vanilla, x, y, -0.34, 1.379, 0.125, 1.044, 0, a)
  }
  for (const s of [-1, 1]) orb(red, -3.025 + s * 0.144, 1.019, -0.312, 0.304, 0.353, 0.342, 0, 0, -s * 0.22)
  plank(wood, -3.02, 1.403, -0.326, 0.069, 0.373, 0.072, 0, 0, -0.16)
  orb(green, -2.826, 1.466, -0.31, 0.228, 0.09, 0.112, 0, 0, 0.415)
  put('disc', teal, 3.111, 0.46, -0.299, 0.406, 0.92, 0.406)
  put('rim', mint, 3.111, 0.914, -0.299, 0.456, 0.46, 0.456)
  put('star', vanilla, 3.111, 0.51, 0.113, 0.469)
  for (let i = 0; i < 5; i++) {
    const a = 0.214 * (i - 2),
      x = 3.111 + 0.189 * (i - 2),
      h = 1.387 + Math.sin(i * 3.71) * 0.137
    put('disc', paints[i], x, h - 0.209, -0.31, 0.083, 0.94, 0.083, 0, 0, -a)
    put(
      'partyCone',
      vanilla,
      x + 0.56 * Math.sin(a),
      h - 0.21 + 0.56 * Math.cos(a),
      -0.31,
      0.212,
      0.278,
      0.212,
      0,
      0,
      -a,
    )
    orb(ink, x + 0.681 * Math.sin(a), h - 0.21 + 0.681 * Math.cos(a), -0.31, 0.035)
  }
  // Open exercise book, a striped pencil and a two-tone eraser in the foreground.
  plank(0xfe7184, -1.71, 0.034, 1.082, 1.479, 0.067, 0.798, 0, 0.16)
  for (const s of [-1, 1])
    put('bookPage', vanilla, -1.71, 0.112, 1.082, 0.756, 0.731, 0.693, 0, s < 0 ? Math.PI + 0.16 : 0.16)
  for (const s of [-1, 1])
    for (let i = 0; i < 5; i++) {
      const dx = s * 0.332,
        dz = 0.117 * i - 0.24
      plank(
        i === 0 ? red : sky,
        -1.71 + dx * 0.987 + dz * 0.159,
        0.211,
        1.082 + dz * 0.987 - dx * 0.159,
        0.471,
        0.008,
        0.016,
        0,
        0.16,
      )
    }
  soft(pink, 2.291, 0.089, 0.94, 0.623, 0.18, 0.357, 0, -0.34)
  soft(0x7f94ee, 2.141, 0.096, 0.89, 0.32, 0.192, 0.381, 0, -0.34)
  finish()
  const pencil = new T.Group()
  room.add(pencil)
  const parts = roomBuilder(pencil)
  parts.put('disc', gold, 0, 0, 0, 0.078, 1.184, 0.078, 0, 0, Math.PI / 2)
  parts.put('disc', mint, 0.548, 0, 0, 0.087, 0.12, 0.087, 0, 0, Math.PI / 2)
  parts.put('disc', pink, 0.651, 0, 0, 0.083, 0.136, 0.083, 0, 0, Math.PI / 2)
  parts.put('partyCone', vanilla, -0.709, 0, 0, 0.2, 0.248, 0.2, 0, 0, Math.PI / 2)
  parts.put('bead', ink, -0.819, 0, 0, 0.028)
  parts.finish()
  return pencil
}
