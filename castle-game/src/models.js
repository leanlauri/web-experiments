import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const pieces = {},
  materials = new Map()
const stone = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.88 })
export async function loadModels() {
  const { scene } = await new GLTFLoader().loadAsync('./pieces.glb')
  scene.traverse((m) => {
    if (!m.isMesh) return
    if (!m.geometry.attributes.normal) m.geometry.computeVertexNormals()
    pieces[m.name] = m.geometry
  })
}
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  parent.add(g)
  g.position.set(x, y, z)
  return g
}
export function part(parent, kind, color, x, y, z, w = 1, h = w, d = w) {
  if (!materials.has(color)) materials.set(color, new T.MeshStandardMaterial({ color, roughness: 0.62 }))
  const mesh = new T.Mesh(pieces[kind], materials.get(color))
  mesh.position.set(x, y, z)
  mesh.scale.set(w, h, d)
  mesh.castShadow = mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}
export const box = (p, ...a) => part(p, 'rock', ...a)
export const soft = (p, ...a) => part(p, 'soft', ...a)
export const orb = (p, ...a) => part(p, 'ball', ...a)
export const rod = (p, ...a) => part(p, 'rod', ...a)
export const leaf = (p, ...a) => part(p, 'leaf', ...a)
export function bar(p, color, x1, y1, x2, y2, z, w, d = w) {
  const o = box(p, color, (x1 + x2) / 2, (y1 + y2) / 2, z, w, Math.hypot(x2 - x1, y2 - y1), d)
  o.rotation.z = Math.atan2(x1 - x2, y2 - y1)
  return o
}

// Bake each fixed assembly to a single indexed mesh, keeping shared Sculta parts intact.
export function bake(root, tint = 1) {
  root.updateWorldMatrix(true, true)
  const inverse = root.matrixWorld.clone().invert()
  const at = new T.Vector3(),
    transform = new T.Matrix4(),
    normal = new T.Matrix3()
  const pos = [],
    normals = [],
    colors = [],
    indices = []
  root.traverse((m) => {
    if (!m.isMesh) return
    const g = m.geometry,
      c = m.material.color,
      offset = pos.length / 3
    transform.multiplyMatrices(inverse, m.matrixWorld)
    normal.getNormalMatrix(transform)
    for (let i = 0; i < g.attributes.position.count; i++) {
      at.fromBufferAttribute(g.attributes.position, i).applyMatrix4(transform)
      pos.push(at.x, at.y, at.z)
      const shade = typeof tint === 'function' ? tint(at) : tint
      colors.push(c.r * shade, c.g * shade, c.b * shade)
      at.fromBufferAttribute(g.attributes.normal, i).applyNormalMatrix(normal)
      normals.push(at.x, at.y, at.z)
    }
    for (const i of g.index.array) indices.push(offset + i)
  })
  const geometry = new T.BufferGeometry()
  geometry.setIndex(indices)
  for (const [key, data] of Object.entries({ position: pos, normal: normals, color: colors }))
    geometry.setAttribute(key, new T.Float32BufferAttribute(data, 3))
  const mesh = new T.Mesh(geometry, stone)
  mesh.castShadow = mesh.receiveShadow = mesh.userData.baked = true
  root.clear().add(mesh)
  return mesh
}

const gold = 0xffac18,
  brass = 0xb7681a,
  bright = 0xffe969,
  blue = 0x1168fa,
  navy = 0x202442,
  iron = 0x657595,
  silver = 0xbfdbf6,
  white = 0xfaffff,
  red = 0xe52237

export function knight(scene) {
  const root = group(scene),
    body = group(root),
    head = group(body, 0, 1.08, 0)
  const helmet = group(head)
  part(helmet, 'helm', silver, 0, 0, 0, 1.13, 1.15, 1.13)
  orb(helmet, iron, 0.215, -0.04, 0.024, 0.36, 0.304, 0.449)
  orb(helmet, 0x101833, 0.263, -0.042, 0.024, 0.355, 0.235, 0.448)
  orb(helmet, silver, 0.06, 0.114, 0, 0.546, 0.077, 0.5)
  orb(helmet, white, -0.016, 0.158, 0.005, 0.482, 0.044, 0.48)
  for (const s of [-1, 1]) {
    orb(helmet, bright, 0.599, -0.038, s * 0.154, 0.05, 0.106, 0.045)
    orb(helmet, iron, -0.098, -0.04, s * 0.438, 0.157, 0.16, 0.06)
    orb(helmet, gold, -0.098, -0.04, s * 0.49, 0.084, 0.085, 0.032)
    orb(helmet, white, -0.124, -0.01, s * 0.516, 0.027)
  }
  rod(helmet, brass, -0.09, 0.43, 0, 0.121, 0.137, 0.121)
  rod(helmet, gold, -0.09, 0.48, 0, 0.142, 0.077, 0.142)
  bake(helmet)
  const plume = group(head, -0.09, 0.485, 0)
  part(plume, 'plume', blue, 0, 0, 0, 1.32, 1, 1.7)
  part(plume, 'plume', 0x163ccb, 0, 0, 0, 1.18, 0.78, 1.6).rotation.z = 0.34
  bake(plume)
  const crown = group(head, 0, 0.29, 0)
  rod(crown, gold, 0, 0.115, 0, 0.45, 0.21, 0.45)
  for (let i = 0; i < 7; i++) {
    const a = (2 * i * Math.PI) / 7
    const x = 0.362 * Math.sin(a),
      z = 0.362 * Math.cos(a)
    part(crown, 'tip', bright, x, 0.338, z, 0.21, 0.38, 0.21)
    orb(crown, gold, x, 0.54, z, 0.063)
  }
  orb(crown, red, 0, 0.15, 0.435, 0.076)
  bake(crown)
  const armor = group(body)
  soft(armor, iron, 0, 0.48, 0, 0.55, 0.586, 0.584)
  orb(armor, silver, 0.045, 0.58, 0, 0.315, 0.246, 0.336)
  rod(armor, 0x613337, 0, 0.367, 0, 0.335, 0.12, 0.324)
  box(armor, gold, 0.3, 0.374, 0.071, 0.104, 0.138, 0.187)
  orb(armor, red, -0.04, 0.73, 0, 0.42, 0.129, 0.418)
  orb(armor, brass, -0.17, 0.679, 0.325, 0.093)
  orb(armor, gold, -0.17, 0.69, 0.36, 0.077)
  orb(armor, iron, -0.154, 0.478, 0.34, 0.15, 0.167, 0.151)
  orb(armor, silver, -0.126, 0.585, 0.318, 0.193, 0.141, 0.161)
  orb(armor, navy, -0.132, 0.392, 0.38, 0.138)
  bake(armor)
  const cape = part(body, 'cape', red, -0.217, 0.704, 0, 1.04, 0.86, 0.92)
  const feet = []
  for (const s of [-1, 1]) {
    const foot = group(root, 0.14 * s, 0.14, -s * 0.134)
    soft(foot, navy, 0, -0.045, 0, 0.369, 0.174, 0.275)
    soft(foot, iron, 0.026, 0.057, 0, 0.351, 0.218, 0.268)
    box(foot, silver, 0.068, 0.084, 0, 0.326, 0.134, 0.276)
    bake(foot)
    feet.push(foot)
  }
  const hand = group(body, 0.49, 0.485, 0.08)
  orb(hand, navy, 0, 0, 0, 0.129)
  const sword = group(hand)
  rod(sword, 0x703634, 0, 0, 0, 0.057, 0.52, 0.057)
  orb(sword, gold, 0, -0.211, 0, 0.084)
  soft(sword, gold, 0, 0.171, 0, 0.47, 0.093, 0.119)
  part(sword, 'blade', 0xd1e8ff, 0, 0.2, 0)
  box(sword, white, -0.028, 0.48, 0.034, 0.023, 0.55, 0.011)
  orb(sword, blue, 0, 0.176, 0.059, 0.069)
  bake(sword)
  const gun = group(hand)
  box(gun, 0x904321, 0.12, 0.09, 0.02, 0.69, 0.19, 0.199)
  rod(gun, iron, 0.39, 0.2, 0.02, 0.136, 0.72, 0.135).rotation.z = 1.57
  for (const x of [0.13, 0.711]) rod(gun, gold, x, 0.2, 0.02, 0.159, 0.09, 0.16).rotation.z = 1.57
  rod(gun, navy, 0.763, 0.2, 0.02, 0.089, 0.018, 0.089).rotation.z = 1.57
  bake(gun)
  return { root, body, head, plume, crown, feet, hand, sword, gun, cape }
}

export function wonkosaurus(scene, variant) {
  const root = group(scene),
    body = group(root),
    skin = group(body)
  const green = [0x60ce35, 0xfa7a2c, 0x38c093][variant],
    dark = [0x259748, 0xd94725, 0x13727e][variant],
    tummy = 0xffe284,
    ivory = 0xfff1cf
  orb(skin, dark, -0.086, 0.523, 0, 0.581, 0.388, 0.385)
  orb(skin, green, -0.092, 0.548, 0, 0.523, 0.36, 0.398)
  orb(skin, tummy, 0.088, 0.427, 0, 0.48, 0.264, 0.378)
  part(skin, 'tail', green, -0.476, 0.485, 0, 1, 0.92, 1).rotation.z = Math.PI / 2
  for (let i = 0; i < 5; i++) {
    part(
      skin,
      'spine',
      ivory,
      -0.97 + i * 0.22,
      [0.701, 0.693, 0.784, 0.85, 0.857][i],
      0,
      0.74 + i * 0.092,
      0.69 + i * 0.117,
      1,
    )
  }
  orb(skin, green, 0.37, 0.784, 0, 0.424, 0.427, 0.435)
  part(skin, 'spine', ivory, 0.227, 1.135, 0, 1.06, 1.07, 1)
  soft(skin, 0x552432, 0.654, 0.593, 0, 0.751, 0.211, 0.672)
  soft(skin, 0xf6d887, 0.655, 0.487, 0, 0.688, 0.167, 0.693)
  soft(skin, [0x7ad63c, 0xff9836, 0x65d499][variant], 0.694, 0.73, 0, 0.756, 0.267, 0.749)
  for (const s of [-1, 1]) {
    orb(skin, white, 0.535, 0.956, s * 0.336, 0.172, 0.177, 0.091)
    orb(skin, 0x251c33, 0.594, 0.959, s * 0.402, 0.085, 0.114, 0.05)
    orb(skin, white, 0.621, 0.992, s * 0.44, 0.027)
    soft(
      skin,
      [0x1b6234, 0x86232b, 0x115558][variant],
      0.507,
      1.092,
      s * 0.38,
      0.359,
      0.081,
      0.099,
    ).rotation.z = -0.42
    orb(skin, 0x347139, 0.936, 0.838, s * 0.183, 0.044, 0.032, 0.048)
    for (const x of [0.619, 0.885])
      part(skin, 'tip', white, x, 0.574, s * 0.32, 0.056, 0.141, 0.049).rotation.z = Math.PI
    for (const x of [-0.36, -0.195, -0.039]) orb(skin, dark, x, 0.645, s * 0.36, 0.05)
  }
  if (variant === 2) {
    orb(skin, iron, 0.294, 1.173, 0, 0.414, 0.173, 0.408)
    rod(skin, gold, 0.294, 1.146, 0, 0.418, 0.062, 0.42)
    part(skin, 'plume', 0x9733ec, 0.294, 1.26, 0, 0.699, 0.626, 1.23)
  }
  bake(skin)
  const feet = []
  for (const x of [-0.38, 0.254])
    for (const s of [-1, 1]) {
      const foot = group(root, x, 0.147, s * 0.231)
      orb(foot, dark, 0, 0.108, 0, 0.144, 0.231, 0.124)
      orb(foot, green, 0.031, -0.018, 0, 0.221, 0.135, 0.16)
      for (const z of [-0.067, 0.067]) orb(foot, ivory, 0.204, -0.052, z, 0.076, 0.065, 0.044)
      bake(foot)
      feet.push(foot)
    }
  return { root, body, feet }
}

export function treasure(scene, item) {
  const { x, y, type } = item
  const root = group(scene, x, y, 0.04)
  if (type === 'coins') {
    rod(root, 0xff9200, 0, 0, 0, 0.267, 0.108, 0.267).rotation.x = 1.57
    for (const s of [-1, 1]) {
      part(root, 'rim', 0xffdc27, 0, 0, s * 0.055, 0.275).rotation.x = 1.57
      part(root, 'star', 0xffdf39, 0, 0, s * 0.075, 0.386, 0.386, 0.226)
    }
  } else if (type === 'apples') {
    part(root, 'apple', 0xff1824, 0, 0, 0, 1.15)
    orb(root, 0xffb7a5, -0.156, 0.136, 0.281, 0.048, 0.077, 0.025).rotation.z = -0.45
    rod(root, 0x673423, 0.014, 0.345, 0, 0.035, 0.311, 0.035).rotation.z = -0.21
    leaf(root, 0x68d11c, 0.025, 0.366, 0, 0.235, 0.333, 0.301).rotation.z = -1.145
  } else {
    const lid = group(root, 0, 0.461, -0.371)
    const bottom = group(root)
    soft(bottom, 0x96411b, 0, 0.26, 0, 1.405, 0.538, 0.827)
    box(bottom, 0x43233b, 0, 0.516, 0, 1.26, 0.051, 0.747)
    soft(lid, 0xb35019, 0, 0.124, 0.371, 1.449, 0.535, 0.887)
    for (const s of [-1, 1]) {
      box(bottom, gold, s * 0.536, 0.277, 0, 0.157, 0.527, 0.845)
      soft(lid, gold, s * 0.536, 0.127, 0.371, 0.181, 0.559, 0.931)
      box(bottom, brass, 0, 0.275 + s * 0.204, 0, 1.443, 0.098, 0.871)
      orb(bottom, bright, s * 0.537, 0.279, 0.427, 0.04)
    }
    box(bottom, gold, 0, 0.447, 0.441, 0.315, 0.297, 0.081)
    orb(bottom, navy, 0, 0.477, 0.493, 0.063)
    box(bottom, navy, 0, 0.41, 0.493, 0.049, 0.097, 0.022)
    bake(lid)
    bake(bottom)
    root.userData.lid = lid
    return root
  }
  bake(root)
  return root
}
