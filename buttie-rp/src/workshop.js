import * as T from 'three'
import { roomBuilder } from './interior.js'
import { projects } from './play.js'

const ivory = 0xfff8de,
  rose = 0xff679d,
  gold = 0xffcb37,
  mint = 0x5eeac3,
  plum = 0x693783,
  sky = 0x57ccfc
const colors = [rose, gold, mint, 0xb08dfa, sky]

function object(parent, build) {
  const group = new T.Group()
  const { put, finish } = roomBuilder(group)
  build(put)
  finish()
  parent.add(group)
  return group
}

function project(group, index, step) {
  return object(group, (put) => {
    if (index === 0) {
      put('cushion', plum, 0, 0, 0, 0.17, 0.95, 0.17)
      for (const s of [-1, 1]) {
        put('panel', plum, s * 0.095, 0.57, 0, 0.039, 0.35, 0.043, 0, 0, -s * 0.5)
        put('bead', gold, s * 0.178, 0.72, 0, 0.065)
        if (step >= 1) put('butterflyWing', 0xb28afa, 0, 0, 0, 3.23, 3.23, 3.23, 0, s === 1 ? 0 : Math.PI)
        if (step >= 2) {
          put('bead', gold, s * 0.516, 0.34, 0.04, 0.155, 0.155, 0.02)
          put('cheek', rose, s * 0.346, -0.23, 0.05, 2.25)
        }
      }
    } else if (index === 1) {
      put('cushion', sky, 0, -0.21, 0, 0.149, 1.4, 0.148)
      if (step >= 1) put('star', gold, 0, 0.43, 0, 1.26)
      if (step >= 2) {
        for (const s of [-1, 1]) {
          put('ribbon', s === 1 ? mint : rose, s * 0.2, -0.316, 0.088, 1.2, 1.1, 1, s * 0.031, 0, s * 0.47)
          put('bead', plum, s * 0.117, 0.45, 0.094, 0.045)
        }
        put('smile', plum, 0, 0.37, 0.095, 0.62)
      }
    } else {
      put('panel', mint, 0, 0, 0, 1.48, 1.12, 0.114)
      put('panel', ivory, 0, 0, 0.068, 1.345, 0.987, 0.049)
      if (step >= 1) put('cheek', rose, 0, 0.057, 0.119, 6.65)
      if (step >= 2)
        for (const s of [-1, 1])
          for (const a of [-1, 1]) put('star', s === a ? gold : sky, s * 0.448, a * 0.269, 0.118, 0.224)
    }
  })
}

export function workshop(home) {
  const gallery = projects.map((_, i) => {
    const work = project(home, i, 2)
    work.scale.setScalar(0.7)
    work.position.set([-2.14, 2.08, 0][i], i === 2 ? 1.03 : 2.71, -4.23)
    return work
  })
  const steps = projects.map((_, i) => [0, 1, 2].map((n) => project(home, i, n)))
  const supplies = object(home, (put) => {
    for (let i = 0; i < 5; i++) {
      const tilt = (2 - i) * 0.26
      put('panel', colors[i], (i - 2) * 0.21, 0.7, 0, 0.135, 0.92, 0.135, 0, 0, tilt)
      put('bead', colors[i], (i - 2) * 0.21 - Math.sin(tilt) * 0.45, 0.7 + Math.cos(tilt) * 0.45, 0, 0.066)
    }
  })
  const book = object(home, (put) => {
    put('panel', plum, 0, -0.116, 0, 1.92, 0.107, 1.17)
    for (const s of [-1, 1]) {
      put('bookPage', ivory, 0, 0, 0, 1, 1, 1, 0, s === 1 ? 0 : Math.PI)
      for (let i = 0; i < 3; i++)
        put('panel', 0xc4977d, s * 0.44, 0.137, 0.177 + i * 0.108, i === 2 ? 0.34 : 0.54, 0.017, 0.029)
    }
  })
  book.position.set(0, 0.63, 1.08)
  book.rotation.x = 0.56
  const spread = object(book, (put) => {
    put('star', gold, 0.43, 0.165, -0.16, 0.46, 0.46, 0.32, -Math.PI / 2)
    put('cheek', rose, -0.43, 0.17, -0.16, 4.14, 4.14, 2, -Math.PI / 2)
  })
  const leaf = object(book, (put) => {
    put('panel', ivory, 0.44, 0, 0, 0.87, 0.027, 1.05)
    for (let i = 0; i < 3; i++)
      put('panel', 0xc4977d, 0.44, 0.016, 0.177 + i * 0.108, i === 2 ? 0.34 : 0.54, 0.017, 0.029)
  })
  leaf.position.y = 0.16
  const books = [],
    boxes = []
  const shelf = 4.57
  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < 4; j++) {
      const x = shelf + (i === 0 ? -1.49 : 0.312) + j * 0.34,
        y = i === 0 ? 0.31 : 1.48,
        h = 0.64 + ((j + i) % 3) * 0.13
      books.push(
        object(home, (put) => {
          put('panel', colors[(j + i) % 5], x, y + h / 2, -3.784, 0.31, h, 0.731)
          put('panel', ivory, x, y + 0.167, -3.405, 0.26, 0.071, 0.04)
        }),
      )
    }
    const box = object(home, (put) => {
      put('cushion', i ? rose : gold, 0, 0.347, 0, 1.39, 0.693, 0.935)
      put('cushion', ivory, 0, 0.4, 0.482, 0.46, 0.127, 0.087)
    })
    boxes.push(box)
  }
  return (p, t) => {
    const { toys = {}, activity } = p
    books.forEach((b, i) => (b.visible = toys.book !== i))
    book.visible = toys.book !== undefined
    book.position.x = activity === 'book' ? 0 : 2.18
    book.position.z = activity === 'book' ? 1.08 : -1.84
    const turn = T.MathUtils.smoothstep(t - (toys.turnedAt ?? -1), 0, 0.51)
    leaf.visible = !!toys.page && turn < 1
    leaf.rotation.z = Math.PI * turn
    spread.scale.x = toys.page && turn > 0.5 ? -1 : 1
    book.rotation.z = Math.sin(t * 2.9) * 0.023
    const crafting = activity === 'craft'
    boxes.forEach((box, i) => {
      if (toys.box === i && activity !== 'box' && !crafting) box.position.set(2.38, 0.12, -1.84)
      else if (toys.box === i) box.position.set(crafting ? -1.71 : 0, 0.14, 1.21)
      else box.position.set(shelf + (i ? -0.87 : 0.87), i ? 1.51 : 0.33, -3.795)
    })
    supplies.visible = toys.box !== undefined
    if (supplies.visible) supplies.position.copy(boxes[toys.box].position)
    gallery.forEach((work, i) => {
      work.visible = !!(toys.gallery & (1 << i))
      work.rotation.z = 0.063 * Math.sin(t * 2 + i)
      steps[i].forEach((item, n) => {
        item.visible = crafting && p.idea === i && toys.step === n
        if (!item.visible) return
        item.position.set(0, 1.11 + 0.068 * Math.sin(t * 4), 1.25)
        item.rotation.set(-0.4, n === 2 ? 0.3 * Math.sin(t * 4) : 0, n === 2 ? 0.097 * Math.sin(t * 3) : 0)
      })
    })
  }
}

// The same six blocks can form a pyramid, scatter on the rug or stack into a tower.
export function blockSet(home) {
  const blocks = Array.from({ length: 6 }, (_, i) =>
    object(home, (put) => {
      put('cushion', colors[(i + 2) % 5], 0, 0, 0, 0.79, 0.79, 0.79)
      if (i % 2) put('star', ivory, 0, 0.02, 0.409, 0.47)
      else put('cheek', ivory, 0, 0.02, 0.409, 4.4)
    }),
  )
  return ({ toys = {}, activity, x: playerX, z: playerZ }, time) => {
    const { stack, stackedAt } = toys
    const f = T.MathUtils.smoothstep(time - (stackedAt ?? -10), 0, stack ? 0.44 : 0.66)
    blocks.forEach((block, i) => {
      block.visible = activity !== 'tent' && !(stack > 2 && playerX < -3.8 && playerZ < 1.5)
      const row = i < 3 ? 0 : i < 5 ? 1 : 2
      const x = -5.87 + [0, 1, 2, 0.5, 1.5, 1][i] * 0.81
      if (stack === undefined) {
        block.position.set(x, 0.407 + row * 0.797, 2.56)
        block.rotation.set(0, 0, 0)
        return
      }
      const lift = i === stack - 1 ? f : i < stack ? 1 : stack === 0 && stackedAt !== undefined ? 1 - f : 0
      const scatteredX = -5.97 + 0.91 * (i % 3)
      block.position.set(
        T.MathUtils.lerp(scatteredX, -5.06, lift),
        0.41 + i * 0.795 * lift + 0.94 * Math.sin(lift * Math.PI),
        T.MathUtils.lerp(i < 3 ? 1.62 : 3.47, 2.56, lift),
      )
      block.rotation.set(
        0,
        (1 - lift) * Math.sin(i * 1.35) * 0.43,
        Math.sin(lift * Math.PI) * (i % 2 ? 1 : -1) * 1.56,
      )
    })
  }
}
