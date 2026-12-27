import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js'

export const pieces = {}
const materials = new Map(),
  plush = new Map()
const black = 0x26162a
let loading

export function loadToys() {
  return (loading ??= new GLTFLoader()
    .loadAsync('./toys.glb')
    .then(({ scene }) => {
      scene.traverse((node) => {
        if (node.isMesh) {
          pieces[node.name] = node.geometry
          node.geometry.computeVertexNormals()
        }
      })
    })
    .catch((error) => {
      loading = null
      throw error
    }))
}

function material(color) {
  if (!materials.has(color))
    materials.set(
      color,
      new T.MeshStandardMaterial({
        color,
        roughness: color === black ? 0.26 : 0.91,
      }),
    )
  return materials.get(color)
}

function part(parent, type, color, x, y, z, w = 1, h = w, d = w) {
  const mesh = new T.Mesh(pieces[type], material(color))
  mesh.position.set(x, y, z)
  mesh.scale.set(w, h, d)
  parent.add(mesh)
  return mesh
}
export const ball = (parent, ...args) => part(parent, 'bead', ...args)

function eyes(parent, x, y, z, r) {
  for (const sign of [-1, 1]) {
    ball(parent, black, sign * x, y, z, r, r * 1.17, 0.58 * r)
    ball(parent, 0xffffff, sign * x - 0.24 * r, y + 0.5 * r, z + 0.48 * r, r * 0.24)
  }
}

function sleepyEyes(model, x, y, z, radius) {
  const awake = new T.Group(),
    asleep = new T.Group()
  eyes(awake, x, y, z, radius)
  for (const s of [-1, 1])
    part(asleep, 'smile', black, s * x, y, z + 0.009, radius * 9.75, radius * 9.9, radius * 10.6)
  asleep.visible = false
  model.add(awake, asleep)
  model.userData.eyes = { awake, asleep }
}

function bat(parent) {
  const hat = new T.Group()
  hat.position.set(0, 1.77, 0.08)
  hat.rotation.z = -0.13
  parent.add(hat)
  for (const side of [-1, 1]) {
    part(hat, 'wing', 0x725298, side * 0.14, 0.09, 0, side, 1, 1)
    part(hat, 'batEar', 0x604778, side * 0.14, 0.33, 0.01).rotation.z = -side * 0.27
  }
  ball(hat, 0x543a78, 0, 0.13, 0, 0.24, 0.21, 0.22)
  ball(hat, 0xff9ec2, 0, 0.05, 0.13, 0.16, 0.094, 0.1)
  eyes(hat, 0.084, 0.205, 0.191, 0.029)
  return hat
}

const palettes = [
  [0x58c9ff, 0xb47aed, 0xff89c4],
  [0x86e9c2, 0xff91b7, 0xffb259],
  [0xffc2ea, 0xff8c84, 0xffda73],
  [0xb69bff, 0x7ad4f9, 0x71edc6],
  [0xffee8d, 0xfda771, 0xf26da0],
  [0x8edeff, 0x8290ed, 0xb89ffa],
  [0xffae86, 0xffdf71, 0x81dca2],
  [0xf8b0ff, 0xc98dff, 0x97e2fc],
  [0xa1de9d, 0x73cafa, 0x9c95fe],
]

// Sample the loft surface in object space so the nap follows every squash and turn.
function fabric(index, detailed) {
  const key = index * 2 + Number(detailed)
  if (plush.has(key)) return plush.get(key)
  const palette = palettes[index].map((value) => new T.Color(value))
  const body = pieces.pillow.clone()
  const p = new T.Vector3(),
    n = new T.Vector3()
  const colorAt = ({ x, y, z }) => {
    const radius = Math.hypot(x, Math.max(0, y - 0.38) * 0.7) + 0.13 * Math.max(0, 0.68 - y)
    return palette[y < 0.14 || radius < 0.59 ? 0 : radius < 0.832 && Math.abs(z) > 0.21 ? 1 : 2]
  }
  const colors = []
  for (let i = 0; i < body.attributes.position.count; i++) {
    p.fromBufferAttribute(body.attributes.position, i)
    colors.push(...colorAt(p).toArray())
  }
  body.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const cloth = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 })
  const base = new T.Mesh(body, cloth)
  const sampler = new MeshSurfaceSampler(base).build()
  const positions = [],
    normals = [],
    shades = []
  const c = new T.Color(),
    rand = () => Math.random() - 0.5
  for (let i = 0; i < (detailed ? 66000 : 11500); i++) {
    sampler.sample(p, n)
    n.normalize()
    c.copy(colorAt(p)).multiplyScalar(0.79 + Math.random() * 0.53)
    const w = detailed ? 0.009 : 0.014
    const l = 0.016 + Math.random() * 0.032
    const dx = rand() * w * 2,
      dy = rand() * w * 2,
      dz = rand() * w * 2
    positions.push(
      p.x - dx,
      p.y - dy,
      p.z - dz,
      p.x + dx,
      p.y + dy,
      p.z + dz,
      p.x + n.x * l + rand() * 0.04,
      p.y + n.y * l - 0.01 + rand() * 0.04,
      p.z + n.z * l + rand() * 0.04,
    )
    for (let j = 0; j < 3; j++) {
      normals.push(n.x, n.y, n.z)
      shades.push(c.r, c.g, c.b)
    }
  }
  const fleece = new T.BufferGeometry()
  fleece.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  fleece.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  fleece.setAttribute('color', new T.Float32BufferAttribute(shades, 3))
  // The pile is two-sided, but both faces follow the cushion's outward normal.
  const fur = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  fur.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      'vec3 normal = normalize(vNormal);',
    )
  }
  base.add(new T.Mesh(fleece, fur))
  plush.set(key, base)
  return base
}

export function rainbow(index = 0, detailed = false) {
  const model = new T.Group()
  model.add(fabric(index, detailed).clone())
  sleepyEyes(model, 0.224, 1.012, 0.548, 0.081)
  part(model, 'smile', black, 0, 0.976, 0.577)
  for (const s of [-1, 1]) {
    part(model, 'cheek', 0xff73ab, s * 0.355, 0.89, 0.553, 1.12).rotation.y = s * 0.15
  }
  model.userData.hat = bat(model)
  model.userData.hat.visible = false
  return model
}

export function villager(name) {
  if (name === 'Butko') return rainbow(1)
  const toy = new T.Group()
  const brown = 0xc17a43,
    cream = 0xffedc1,
    yellow = 0xffbb39
  if (name === 'Ferrandina') {
    ball(toy, brown, 0, 0.64, 0, 0.64, 0.65, 0.49)
    ball(toy, brown, 0, 1.66, 0, 0.56, 0.52, 0.49)
    for (const s of [-1, 1]) {
      ball(toy, brown, s * 0.43, 2, 0, 0.22, 0.25, 0.16)
      ball(toy, 0xff9fa9, s * 0.43, 2, 0.11, 0.136, 0.17, 0.07)
      ball(toy, brown, s * 0.65, 0.81, 0, 0.18, 0.33, 0.2).rotation.z = s * 0.72
      ball(toy, brown, s * 0.3, 0.18, 0.27, 0.25, 0.21, 0.26)
    }
    ball(toy, cream, 0, 1.52, 0.438, 0.23, 0.17, 0.12)
    ball(toy, black, 0, 1.58, 0.556, 0.08, 0.058, 0.044)
    sleepyEyes(toy, 0.194, 1.76, 0.46, 0.075)
    ball(toy, 0x6bb85b, 0, 1.19, 0, 0.54, 0.11, 0.45)
    ball(toy, 0x70c657, -0.42, 1.03, 0.37, 0.14, 0.4, 0.06).rotation.z = -0.55
    ball(toy, 0xdc4c7b, 0, 2.1, 0, 0.33, 0.16, 0.3)
    ball(toy, 0xf36099, 0, 2.061, 0.27, 0.35, 0.04, 0.18)
  } else if (name === 'Snorlax') {
    // The bean-shaped blue plush and tiny toes in the pencil sketch.
    ball(toy, 0x5494ce, 0, 1.12, 0, 1.04, 1.11, 0.8)
    ball(toy, cream, 0, 0.84, 0.48, 0.8, 0.82, 0.4)
    for (const s of [-1, 1]) {
      ball(toy, 0x66b2e2, s * 0.98, 1.03, 0.01, 0.16, 0.26, 0.18)
      ball(toy, cream, s * 0.36, 0.16, 0.36, 0.25, 0.17, 0.23)
      part(toy, 'smile', black, s * 0.27, 1.67, 0.685, 1.14, 0.86, 1)
    }
    ball(toy, 0xf6a5a9, 0, 1.55, 0.756, 0.092, 0.055, 0.05)
  } else if (name === 'William') {
    ball(toy, yellow, 0, 0.97, 0, 0.5, 0.75, 0.44)
    for (const y of [0.68, 0.96]) ball(toy, 0x744330, 0, y, 0, 0.51, 0.144, 0.45)
    for (const s of [-1, 1]) {
      ball(toy, 0xfff7f1, 0.44 * s, 1.12, -0.12, 0.34, 0.49, 0.15).rotation.z = -s * 0.44
      ball(toy, black, s * 0.2, 1.73, 0, 0.028, 0.22, 0.028).rotation.z = -s * 0.3
      ball(toy, 0xf9945a, s * 0.26, 1.93, 0, 0.08)
    }
    sleepyEyes(toy, 0.17, 1.38, 0.354, 0.068)
    part(toy, 'smile', black, 0, 1.275, 0.423, 0.74)
  } else {
    ball(toy, 0xf68b32, 0, 0.87, 0, 0.47, 0.86, 0.43)
    sleepyEyes(toy, 0.185, 1.29, 0.35, 0.061)
    for (let i = 0; i < 8; i++) {
      const y = 0.37 + i * 0.098
      ball(
        toy,
        0x5c3b39,
        i % 2 ? 0.045 : -0.045,
        y,
        0.43 * Math.sqrt(1 - ((y - 0.87) / 0.86) ** 2),
        0.086,
        0.034,
        0.04,
      )
    }
    ball(toy, 0xffd732, 0, 1.044, 0.47, 0.068, 0.117, 0.037).rotation.z = 0.29
    for (const s of [-1, 1]) ball(toy, 0xf99740, s * 0.21, 0.119, 0.06, 0.18, 0.12, 0.19)
  }
  return toy
}

// Players wear the same plush designs as the villagers, with a fitted hat on each head.
export function playerToy(character = 'Main Character', detailed = false) {
  if (character === 'Main Character' || character === 'Butko')
    return rainbow(character === 'Butko' ? 1 : 0, detailed)
  const model = villager(character)
  const hat = bat(model)
  hat.position.y = { Ferrandina: 2.24, Snorlax: 2.2, William: 1.85, Zip: 1.69 }[character]
  if (character === 'William') hat.position.z = 0.18
  model.userData.hat = hat
  hat.visible = false
  return model
}

export function swirl() {
  const toy = new T.Group()
  const cocoa = 0xb56542
  ball(toy, cocoa, 0, 0.13, 0, 0.409, 0.166, 0.35)
  ball(toy, cocoa, 0.02, 0.326, 0, 0.31, 0.16, 0.28)
  ball(toy, cocoa, -0.047, 0.486, 0, 0.168, 0.132, 0.179)
  ball(toy, cocoa, -0.085, 0.57, 0, 0.084, 0.123, 0.093).rotation.z = 0.45
  eyes(toy, 0.135, 0.26, 0.29, 0.047)
  part(toy, 'smile', black, 0, 0.198, 0.35, 0.64)
  return toy
}

// Keep the attachment points in model space so everything follows the plush's bounce.
const faces = {
  'Main Character': [0.224, 1.012, 0.613, 0.61, 0.55],
  Butko: [0.224, 1.012, 0.613, 0.61, 0.55],
  Zip: [0.185, 1.29, 0.414, 0.79, 0.465],
  Snorlax: [0.27, 1.67, 0.74, 1.13, 0.89],
  William: [0.17, 1.38, 0.412, 0.878, 0.46],
  Ferrandina: [0.194, 1.76, 0.524, 1.12, 0.49],
}

function makeHat(parent, style) {
  if (style === 'Bat’s Gut') return bat(parent)
  const hat = new T.Group()
  parent.add(hat)
  if (style === 'Crown') {
    const gold = 0xffbd36
    part(hat, 'disc', gold, 0, 0.046, 0, 0.392, 0.16, 0.392)
    part(hat, 'rim', 0xffe569, 0, 0.026, 0, 0.425, 0.39, 0.425)
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3
      const x = Math.sin(a),
        z = Math.cos(a)
      part(hat, 'crownTip', 0xffd341, x * 0.335, 0.055, z * 0.335).rotation.y = a
      ball(hat, 0xffdb55, x * 0.335, 0.45, z * 0.335, 0.063)
      ball(hat, i % 2 ? 0x4ed5fa : 0xff6199, x * 0.394, 0.17, z * 0.394, 0.072, 0.092, 0.072)
    }
  } else {
    part(hat, 'partyCone', 0xee6eac, 0, 0.337, 0)
    for (let i = 0; i < 3; i++) {
      const r = 0.404 - i * 0.115
      part(hat, 'rim', [0x66e7dd, 0xffeb81, 0xa7a0ff][i], 0, 0.005 + i * 0.21, 0, r, 0.42, r)
    }
    ball(hat, 0xffdd59, 0, 0.732, 0, 0.126)
  }
  return hat
}

function makeAccessory(model, character, style) {
  const group = new T.Group()
  const [x, y, z, neck, front] = faces[character]
  if (style === 'Glasses') {
    const plum = 0x5c3769
    for (const s of [-1, 1]) {
      part(group, 'rim', plum, s * x, y, z, x * 0.87, 0.19, x * 0.87).rotation.x = Math.PI / 2
      ball(group, 0xffefe0, s * x - x * 0.58, y + x * 0.51, z + 0.011, 0.02)
    }
    part(group, 'cushion', plum, 0, y + 0.013, z, 0.45 * x, 0.046, 0.052)
  } else if (style === 'Bow tie') {
    for (const s of [-1, 1])
      part(group, 'bowLoop', 0xfe528a, s * 0.174, neck, front, 0.96, 0.88, 1).rotation.z = s * 0.19
    ball(group, 0xffbd45, 0, neck, front + 0.048, 0.099)
  } else if (style === 'Daisy') {
    group.position.set(x * 1.72, y + 0.266, z * 0.66)
    if (character === 'Main Character' || character === 'Butko') group.position.set(0.57, 1.345, 0.376)
    if (character === 'Zip' || character === 'William') group.position.set(0.26, 1.51, 0.23)
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4
      ball(group, 0xfffaf0, Math.sin(a) * 0.14, Math.cos(a) * 0.14, 0, 0.071, 0.12, 0.054).rotation.z = -a
    }
    ball(group, 0xffbc2c, 0, 0, 0.05, 0.109, 0.109, 0.066)
  }
  model.add(group)
  return group
}

export function dress(model, outfit) {
  const parts = model.userData
  const style = outfit.hatStyle || 'Bat’s Gut'
  if ((parts.hatStyle || 'Bat’s Gut') !== style) {
    const old = parts.hat
    parts.hat = makeHat(model, style)
    parts.hat.position.copy(old.position)
    old.removeFromParent()
    parts.hatStyle = style
  }
  parts.hat.visible = outfit.hat
  if (parts.worn !== outfit.accessory) {
    parts.accessory?.removeFromParent()
    parts.worn = outfit.accessory
    parts.accessory = makeAccessory(model, outfit.character, outfit.accessory)
  }
}
