import * as T from 'three'
import { nightWindow } from './night.js'
import { roomBuilder } from './interior.js'
import { ball, rainbow, villager } from './toys.js'
import { catchX, flight } from './house.js'

const ivory = 0xfff8de,
  rose = 0xff779c,
  butter = 0xffcd48,
  teal = 0x40bdb3,
  purple = 0x9775d8,
  sky = 0x65caff,
  wood = 0xb46a49,
  navy = 0x543d74,
  mint = 0x86e5ce,
  pink = 0xffbed7
const paints = [rose, butter, teal, purple, sky]

export function makePlayroom(disk) {
  const home = new T.Group()
  const { put, finish } = roomBuilder(home)
  const soft = (...args) => put('cushion', ...args)
  const box = (...args) => put('panel', ...args)
  const orb = (...args) => put('bead', ...args)
  const ring = (...args) => put('rim', ...args)
  const star = (x, y, z, s, color = butter) => put('star', color, x, y, z, s)
  const rug = (x, z, r, d, y, c) => put('disc', c, x, y, z, r, 0.043, d)
  // Foam puzzle floor with a stitched rainbow rug and a matching exit mat.
  soft(wood, 0, -0.41, 0, 13.97, 0.75, 10.07)
  for (let i = 0; i < 10; i++)
    for (let j = 0; j < 7; j++) {
      const c = [0xffd69a, 0xffe6b6, 0xffd5b3, 0xffe6b6][(i + j * 3) % 4]
      box(c, (i - 4.5) * 1.36, -0.05, (j - 3) * 1.39, 1.35, 0.098, 1.38)
    }
  for (const [i, c] of [ivory, rose, butter, mint, 0x68bada, 0x94dbee].entries())
    rug(0, 0.52, 4.27 - i * 0.202, 3.54 - i * 0.169, 0.017 + i * 0.018, c)
  for (let i = 0; i < 28; i++) {
    const a = (2 * Math.PI * i) / 28
    put(
      'star',
      ivory,
      Math.sin(a) * 3.54,
      0.119,
      0.52 + Math.cos(a) * 2.918,
      0.227,
      0.227,
      0.1,
      -Math.PI / 2,
      a,
    )
  }
  soft(teal, 0, 0.077, 4.43, 2.93, 0.17, 0.98)
  for (const s of [-1, 1]) box(ivory, s * 0.213, 0.177, 4.43, 0.62, 0.05, 0.129, 0, s * 0.54)
  // Wainscoting, a sunlit round window, two strings of bunting.
  box(0xcbb9f6, 0, 2.28, -4.98, 13.8, 4.58, 0.28)
  box(ivory, 0, 4.57, -4.98, 13.98, 0.22, 0.4)
  for (let i = 0; i < 23; i++) {
    soft(i % 2 ? mint : 0x9fe5d6, (i - 11) * 0.593, 0.86, -4.77, 0.59, 1.71, 0.22)
    if (i % 2 === 0) star((i - 11) * 0.593, 1.04, -4.622, 0.34, ivory)
  }
  box(ivory, 0, 1.71, -4.73, 13.74, 0.158, 0.32)
  for (const s of [-1, 1]) {
    soft(mint, s * 6.86, 0.89, 0, 0.27, 1.83, 9.97)
    box(ivory, s * 6.86, 1.81, 0, 0.31, 0.14, 9.95)
    soft(rose, s * 4.11, 0.23, 4.87, 5.48, 0.47, 0.24)
    box(ivory, s * 4.11, 0.48, 4.87, 5.51, 0.092, 0.31)
    for (let i = 0; i < 10; i++) {
      const x = s * (0.43 + i * 0.65),
        y = 4.48 - 0.8 * Math.sin((i * Math.PI) / 9)
      box(ivory, x, y, -4.48, 0.689, 0.041, 0.044, 0, 0, -s * 0.39 * Math.cos((i * Math.PI) / 9))
      put('pennant', paints[(i + (s + 1) * 2) % 5], x, y - 0.259, -4.43, 0.55, 0.66, 1)
    }
  }
  const pane = nightWindow(home, 0, 2.88, -4.335, 2.4, 2.4, true)
  orb(sky, 0, 2.88, -4.565, 1.33, 1.33, 0.087)
  ring(ivory, 0, 2.88, -4.469, 1.45, 0.99, 1.45, Math.PI / 2)
  orb(butter, 0.43, 3.24, -4.418, 0.357, 0.357, 0.061)
  for (let i = 0; i < 4; i++)
    orb(ivory, -0.81 + i * 0.33, 2.55 + 0.12 * Math.sin(i * 1.58), -4.399, 0.36, 0.24, 0.06)
  box(ivory, 0, 2.87, -4.322, 0.089, 2.42, 0.072)
  box(ivory, 0, 2.87, -4.322, 2.42, 0.089, 0.072)
  // A striped reading tent, a teddy and two plump pillows.
  const tent = -4.62
  rug(tent, -2.36, 1.92, 1.92, 0.035, 0xf5a4ae)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++)
      box(
        i % 2 ? pink : 0xff8ea8,
        tent + s * 0.844,
        1.66,
        -3.93 + i * 0.51,
        0.132,
        3.738,
        0.52,
        0,
        0,
        s * 0.474,
      )
    soft(wood, tent + s * 0.755, 1.881, -1.057, 0.114, 4.38, 0.125, 0, 0, s * 0.474)
    soft(s > 0 ? butter : teal, tent + s * 0.78, 0.317, -1.72, 1.12, 0.46, 0.99, 0.25, 0.1, s * -0.23)
  }
  star(tent, 3.22, -0.921, 0.752)
  const bear = villager('Ferendina')
  bear.position.set(tent, 0.12, -2.21)
  bear.scale.setScalar(0.7)
  home.add(bear)
  // A bookcase filled with stories and stackable blocks.
  const shelf = 4.57
  soft(wood, shelf, 1.34, -4.54, 3.655, 2.627, 0.19)
  for (let i = 0; i < 3; i++) {
    soft(ivory, shelf, 0.222 + i * 1.178, -3.962, 3.83, 0.19, 1.28)
    soft(0xf39f61, shelf + (i - 1) * 1.764, 1.359, -3.975, 0.163, 2.442, 1.21)
  }
  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < 4; j++) {
      const x = shelf + (i === 0 ? -1.49 : 0.312) + j * 0.34,
        y = i === 0 ? 0.31 : 1.48
      const h = 0.64 + ((j + i) % 3) * 0.13
      box(paints[(j + i) % 5], x, y + h / 2, -3.784, 0.31, h, 0.731)
      box(ivory, x, y + 0.167, -3.405, 0.26, 0.071, 0.04)
    }
  }
  for (let i = 0; i < 2; i++) {
    soft(i ? rose : butter, shelf + (i ? -0.87 : 0.87), i ? 1.856 : 0.68, -3.795, 1.39, 0.693, 0.935)
    soft(ivory, shelf + (i ? -0.87 : 0.87), i ? 1.92 : 0.73, -3.313, 0.46, 0.127, 0.087)
  }
  for (let i = 0; i < 5; i++) {
    const x = 3.23 + i * 0.65
    soft(paints[i], x, 2.964, -3.929, 0.603, 0.61, 0.61)
    star(x, 2.993, -3.61, 0.38, ivory)
  }
  for (let i = 0; i < 6; i++) {
    const row = i < 3 ? 0 : i < 5 ? 1 : 2
    const x = -5.87 + [0, 1, 2, 0.5, 1.5, 1][i] * 0.81
    soft(paints[(i + 2) % 5], x, 0.407 + row * 0.797, 2.56, 0.79, 0.79, 0.79)
    if (i % 2) star(x, 0.427 + row * 0.797, 2.969, 0.47, ivory)
    else put('cheek', ivory, x, 0.427 + row * 0.797, 2.969, 4.4)
  }
  // An oval railway with three carriages that follow the tangent of the track.
  const train = []
  for (const r of [0.85, 1.06]) ring(navy, 4.68, 0.083, 2.27, r * 1.62, 0.409, r * 1.16)
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * 2 * Math.PI
    box(wood, 4.68 + 1.38 * Math.sin(a), 0.034, 2.27 + 0.987 * Math.cos(a), 0.116, 0.065, 0.646, 0, a)
  }
  for (let i = 0; i < 3; i++) {
    const car = new T.Group()
    const { put: part, finish: complete } = roomBuilder(car)
    part('cushion', [rose, teal, butter][i], 0, 0.263, 0, 0.643, 0.328, 0.416)
    for (const s of [-1, 1])
      for (const end of [-1, 1])
        part('disc', navy, s * 0.195, 0.153, end * 0.219, 0.113, 0.07, 0.113, Math.PI / 2)
    if (i === 0) {
      part('panel', butter, -0.151, 0.592, 0, 0.305, 0.363, 0.39)
      part('panel', navy, -0.151, 0.796, 0, 0.39, 0.08, 0.494)
      part('disc', navy, 0.174, 0.515, 0, 0.075, 0.217, 0.075)
    } else part('bead', i === 1 ? butter : sky, 0, 0.45, 0, 0.193)
    complete()
    home.add(car)
    train.push(car)
  }
  finish()
  const twin = rainbow(1, true),
    shadow = disk.clone()
  const toy = new T.Group()
  ball(toy, rose, 0, 0, 0, 0.363)
  for (const s of [-1, 1]) ball(toy, butter, 0, s * 0.144, 0, 0.356, 0.116, 0.356)
  ball(toy, ivory, -0.107, 0.147, 0.293, 0.083)
  const hearts = []
  for (let i = 0; i < 4; i++) {
    const puff = new T.Group()
    const b = roomBuilder(puff)
    b.put('cheek', i % 2 ? 0xff6095 : pink, 0, 0, 0, 3.56)
    b.finish()
    hearts.push(puff)
    home.add(puff)
  }
  home.add(twin, shadow, toy)
  let greeting = -10
  function animate(player, t, hello, darkness) {
    pane.material.opacity = darkness
    if (hello) greeting = t
    const quiet = player.activity === 'quiet',
      playing = player.activity === 'catch'
    const wave = t - greeting < 2.1
    const x = quiet ? 0.91 : playing ? catchX : 1.57
    const z = playing || quiet ? 0.65 : 0.02
    const hop = wave ? Math.abs(Math.sin((t - greeting) * 8)) * 0.45 : 0
    twin.position.set(x, 0.133 + hop, z)
    shadow.position.set(x, 0.137, z)
    twin.rotation.y = quiet ? 0 : playing ? -0.76 : Math.atan2(player.x - x, player.z - z)
    twin.rotation.z = quiet ? 0.148 : 0.053 * Math.sin(t * 3)
    twin.scale.y = 1 + Math.sin(t * (quiet ? 1.78 : 3.2)) * 0.026
    twin.userData.eyes.awake.visible = !quiet
    twin.userData.eyes.asleep.visible = quiet
    toy.visible = playing
    if (playing) {
      const f = Math.max(0, Math.min(2, (player.ballAt - t) / flight))
      const u = 1 - Math.abs(1 - f)
      toy.position.set((2 * u - 1) * (catchX - 0.837), 1.177 + 6.6 * u * (1 - u), 1.157)
      toy.rotation.z = 4.8 * f
      twin.position.y += 0.245 * Math.max(0, 1 - Math.abs(f - 1) * 5)
    }
    hearts.forEach((heart, i) => {
      const u = (t * 0.342 + i * 0.25) % 1
      heart.visible = quiet || wave
      heart.position.set((quiet ? 0 : x) + 0.48 * Math.sin(i * 2.35 + t * 1.52), 2.174 + 1.851 * u, z)
      heart.scale.setScalar(Math.sin(Math.PI * u))
    })
    train.forEach((car, i) => {
      const a = t * 0.807 - i * 0.731
      car.position.set(4.68 + 1.38 * Math.sin(a), 0.091, 2.27 + 0.987 * Math.cos(a))
      car.rotation.y = Math.atan2(0.987 * Math.sin(a), 1.38 * Math.cos(a))
    })
  }
  return { home, animate }
}
