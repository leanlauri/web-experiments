import * as T from 'three'
import { bagX, familyX as x, sleepingBags } from './family.js'
import { pieces } from './toys.js'

// Five quilted sleeping bags, a starry wall and a light-up dance carpet.
export function makeDen(home, put, berry) {
  const box = (...args) => put('panel', ...args)
  const soft = (...args) => put('cushion', ...args)
  const gold = 0xffdc5d,
    milk = 0xfff1d6,
    plum = 0x695599
  const colors = [0xf777ae, 0x68abea, 0xffac55, 0x9f87f8, 0x59d8b8]
  box(0xb46542, x, -0.39, 0.75, 10.48, 0.69, 14.08)
  box(0xffbe78, x, -0.18, 0.75, 10.42, 0.34, 13.92)
  for (let i = 0; i < 27; i++) box(i % 2 ? 0xffcc89 : 0xffd697, x, -0.052, -5.75 + i * 0.5, 10, 0.095, 0.493)
  box(plum, x, 2.1, -6.12, 10.19, 4.2, 0.27)
  box(milk, x, 4.2, -6.12, 10.26, 0.16, 0.36)
  box(0xb897e6, 28, 1.52, -3, 0.26, 3.04, 6.2)
  box(milk, 28, 3.05, -3, 0.34, 0.16, 6.22)
  box(0xb897e6, 28, 0.58, 3.73, 0.26, 1.25, 7.53)
  box(milk, 28, 1.23, 3.73, 0.34, 0.16, 7.53)
  box(0xb46542, x, 0.19, 7.5, 10, 0.41, 0.22)
  box(milk, x, 0.44, 7.5, 10, 0.1, 0.29)
  put('moonPatch', gold, x, 2.83, -5.83, 1.76)
  for (let i = -6; i <= 6; i++) {
    const dx = i * 0.747
    if (Math.abs(i) > 1)
      put('star', i % 2 ? gold : milk, x + dx, 2.75 + 0.62 * Math.sin(i * 3.8), -5.86, i % 2 ? 0.45 : 0.31)
    put('pennant', colors[(i + 6) % 5], x + dx, 1.16 + 0.037 * dx * dx, -5.72, 0.7, 0.76, 1, 0, 0, 0.076 * dx)
  }
  const bulbs = new T.MeshBasicMaterial({ color: 0xffec9c })
  for (let i = -6; i <= 6; i++) {
    const light = new T.Mesh(pieces.bead, bulbs)
    light.scale.setScalar(0.095)
    light.position.set(x + i * 0.747, 1.54 + 0.021 * i * i, -5.68)
    home.add(light)
  }
  const glow = new T.PointLight(0xffc595, 0, 10, 1.5)
  glow.position.set(x, 3.8, -2.8)
  home.add(glow)
  for (let i = 0; i < 5; i++) {
    const bx = bagX(i)
    soft(colors[i], bx, 0.14, -3, 1.74, 0.34, 3.86)
    soft(milk, bx, 0.405, -4.18, 1.54, 0.34, 1.2)
    soft(colors[i], bx, 0.48, -2.35, 1.78, 0.76, 2.58)
    soft(milk, bx, 0.79, -3.39, 1.77, 0.35, 0.47)
    put(i % 2 ? 'moonPatch' : 'star', milk, bx, 0.87, -2.3, 0.73, 0.73, 0.43, -Math.PI / 2)
    for (const s of [-1, 1]) put('bead', milk, bx + s * 0.52, 0.84, -1.84, 0.065, 0.044, 0.065)
  }
  soft(plum, x, 0.022, 2.59, 8.97, 0.115, 5.84)
  const tiles = new T.InstancedMesh(pieces.cushion, new T.MeshStandardMaterial(), 35)
  const tint = new T.Color()
  const transform = new T.Object3D()
  transform.scale.set(1.19, 0.12, 1.07)
  home.add(tiles)
  for (let i = 0; i < 7; i++)
    for (let j = 0; j < 5; j++) {
      transform.position.set(x + (i - 3) * 1.23, 0.099, 2.59 + (j - 2) * 1.11)
      transform.updateMatrix()
      tiles.setMatrixAt(j * 7 + i, transform.matrix)
    }
  const snacks = []
  for (let i = 0; i < 5; i++) {
    const fruit = berry.clone()
    fruit.scale.setScalar(0.76)
    home.add(fruit)
    snacks.push(fruit)
  }
  let dancing
  return (p, time, darkness) => {
    const disco = p.activity === 'disco'
    glow.intensity = sleepingBags(p) ? 11 : darkness * 4
    if (disco || dancing !== disco) {
      dancing = disco
      for (let i = 0; i < tiles.count; i++) {
        const diagonal = (i % 7) + Math.floor(i / 7)
        const strength = disco ? 1.32 + 0.76 * Math.sin(time * 5 + diagonal) : 1
        tiles.setColorAt(i, tint.setHex(colors[diagonal % 5]).multiplyScalar(strength))
      }
      tiles.instanceColor.needsUpdate = true
    }
    snacks.forEach((fruit, i) => {
      fruit.visible = p.activity === 'picnic' && (i !== 2 || !!p.camp?.guest || p.visit !== undefined)
      if (!fruit.visible) return
      fruit.position.set(bagX(i) + 0.29, 0.29 + 0.078 * Math.sin(time * 7 + i), i === 2 ? 2.25 : 3.49)
      fruit.rotation.z = 0.17 * Math.sin(time * 7 + i)
    })
  }
}
