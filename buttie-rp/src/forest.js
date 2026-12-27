import * as T from 'three'
import { houses } from './village.js'
import { trails, loopRadius, trees, onTrail, worldRadius } from './trails.js'

// Batch the little pieces of felt by shape. Each instance has its own dye.
function garden(scene) {
  const batches = new Map(),
    pose = new T.Object3D()
  const sphere = new T.SphereGeometry(1, 14, 10)
  const bud = new T.SphereGeometry(1, 7, 5)
  const trunk = new T.CylinderGeometry(0.76, 1, 1, 12)
  const cube = new T.BoxGeometry()
  const ring = new T.TorusGeometry(1, 0.135, 8, 32)
  function put(shape, color, x, y, z, w, h = w, d = w, a = 0, b = 0, c = 0) {
    pose.position.set(x, y, z)
    pose.rotation.set(a, b, c, 'YXZ')
    pose.scale.set(w, h, d)
    pose.updateMatrix()
    if (!batches.has(shape)) batches.set(shape, [])
    batches.get(shape).push([pose.matrix.clone(), new T.Color(color)])
  }
  function finish() {
    const mat = new T.MeshLambertMaterial()
    const meshes = []
    if (scene.isScene) {
      // Hide tall foreground foliage when the follow camera crosses the forest edge.
      mat.onBeforeCompile = (shader) => {
        shader.vertexShader = shader.vertexShader.replace(
          '#include <project_vertex>',
          `
          #include <project_vertex>
          vec3 center = (modelViewMatrix * instanceMatrix[3]).xyz;
          if (length(instanceMatrix[1].xyz) > .65 && center.z > -5.8 && abs(center.x) < 4.5) {
            gl_Position = vec4(2.,2.,2.,1.);
          }
        `,
        )
      }
    }
    for (const [shape, parts] of batches) {
      const mesh = new T.InstancedMesh(shape, mat, parts.length)
      parts.forEach(([matrix, color], i) => {
        mesh.setMatrixAt(i, matrix)
        mesh.setColorAt(i, color)
      })
      mesh.castShadow = mesh.receiveShadow = true
      scene.add(mesh)
      meshes.push([mesh, parts])
    }
    return meshes
  }
  return { put, sphere, bud, trunk, cube, ring, finish }
}
const tau = Math.PI * 2

function lawn(rng) {
  const canvas = document.createElement('canvas')
  const size = 3072
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')
  ctx.translate(size / 2, size / 2)
  ctx.scale(size / 120, size / 120)
  ctx.fillStyle = '#88c845'
  ctx.fillRect(-60, -60, 120, 120)
  for (let i = 0; i < 8500; i++) {
    ctx.fillStyle = i % 2 ? '#f5fc7530' : '#56a35423'
    ctx.beginPath()
    ctx.arc(rng() * 96 - 48, rng() * 96 - 48, rng() * 1.34, 0, tau)
    ctx.fill()
  }
  ctx.lineCap = 'round'
  for (let k = 0; k < 4; k++) {
    ctx.strokeStyle = ['#b2cc62', '#d2cd6f', '#ecc37a', '#ffda94'][k]
    ctx.lineWidth = 3.02 - k * 0.32
    for (const [x, z] of [...houses, [0, 18]]) {
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.quadraticCurveTo(x * 0.5 + z * 0.066, z * 0.5 - x * 0.066, x, z)
      ctx.stroke()
    }
    ctx.beginPath()
    ctx.arc(0, 0, 7.1, 0, tau)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(0, 0, loopRadius, 0, tau)
    for (const { ux, uz, x, z } of trails) {
      ctx.moveTo(7 * ux, 7 * uz)
      ctx.lineTo(x, z)
    }
    ctx.stroke()
  }
  for (let i = 0; i < 24500; i++) {
    ctx.fillStyle = i % 2 ? '#ffefac60' : '#84603616'
    ctx.beginPath()
    ctx.ellipse(
      rng() * 88 - 44,
      rng() * 88 - 44,
      0.04 + rng() * 0.126,
      0.025 + rng() * 0.072,
      rng() * 3,
      0,
      tau,
    )
    ctx.fill()
  }
  function shade(x, z, r, alpha) {
    const g = ctx.createRadialGradient(x, z, 0, x, z, r)
    g.addColorStop(0, 'rgba(63,41,23,' + alpha + ')')
    g.addColorStop(1, 'rgba(50,56,22,0)')
    ctx.fillStyle = g
    ctx.fillRect(x - r, z - r, r * 2, r * 2)
  }
  houses.forEach(([x, z, r]) => {
    shade(x, z, r * 1.7, 0.76)
    shade(x + 1.6, z + 0.7, r * 2.1, 0.42)
  })
  for (const [x, z, r] of trees) {
    shade(x, z, r * 3.3, 0.7)
    shade(x + 1.6, z + 0.6, 4.8, 0.26)
  }
  for (let i = 0; i < 165; i++) {
    const a = i * 2.4,
      r = 16 + rng() * 6
    shade(r * Math.cos(a), r * Math.sin(a), rng() * 5, 0.31)
  }
  for (let i = 0; i < 42; i++) {
    const a = i * 2.4,
      r = rng() * 21
    shade(r * Math.sin(a), r * Math.cos(a), 3 + rng() * 3, 0.155)
  }
  const pixels = ctx.getImageData(0, 0, size, size)
  for (let i = 0; i < pixels.data.length; i += 4) {
    const value = (rng() - 0.5) * 27
    for (let j = 0; j < 3; j++) pixels.data[i + j] += value
  }
  ctx.putImageData(pixels, 0, 0)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const grass = new T.Mesh(new T.PlaneGeometry(120, 120), new T.MeshBasicMaterial({ map }))
  grass.rotation.x = -Math.PI / 2
  return grass
}

function cottage(x, z, r, color, glass) {
  const home = new T.Group()
  home.position.set(x, 0, z)
  home.rotation.y = Math.atan2(-x, -z)
  home.scale.set(r * 0.547, r * 0.595, r * 0.547)
  const { put, sphere, cube, ring, trunk, finish } = garden(home)
  const cream = 0xffe7b0,
    wood = 0x884433,
    trim = 0xc36d37
  const profile = (points) =>
    new T.LatheGeometry(
      points.map(([a, b]) => new T.Vector2(a, b)),
      48,
    )
  const walls = profile([
    [0, 0],
    [2.12, 0],
    [2.13, 0.25],
    [2, 1.1],
    [1.84, 2],
    [1.92, 2.7],
    [2.22, 3.3],
    [0, 3.3],
  ])
  put(walls, cream, 0, 0, 0, 1)
  const roof = profile([
    [0, 2.9],
    [2.4, 2.84],
    [2.84, 2.88],
    [3.07, 3],
    [3.16, 3.25],
    [3.08, 3.62],
    [2.83, 4.11],
    [2.4, 4.64],
    [1.8, 5.08],
    [1.19, 5.36],
    [0.66, 5.47],
    [0, 5.52],
  ])
  put(roof, color, 0, 0, 0, 1)
  put(sphere, 0xffd69a, 0, 2.945, 0, 3.01, 0.23, 3.01)
  for (const [count, height, radius, tilt, size] of [
    [11, 3.69, 3.03, 0.4, 0.3],
    [8, 4.61, 2.413, 0.86, 0.37],
    [5, 5.28, 1.34, 1.16, 0.29],
  ]) {
    for (let i = 0; i < count; i++) {
      const a = (tau * i) / count + height
      put(
        sphere,
        0xfff5dc,
        Math.sin(a) * radius,
        height,
        Math.cos(a) * radius,
        size,
        0.105,
        size * 0.98,
        Math.PI / 2 - tilt,
        a,
        0,
      )
    }
  }
  put(trunk, wood, -1.34, 5.04, -0.34, 0.32, 1.78, 0.32, 0, 0, 0.1)
  put(trunk, trim, -1.42, 5.9, -0.34, 0.41, 0.26, 0.41, 0, 0, 0.1)
  for (const [w, depth, dye] of [
    [0.858, 2.02, wood],
    [0.708, 2.09, trim],
  ]) {
    put(cube, dye, 0, 0.66, depth, w * 2, 1.32, 0.22)
    put(sphere, dye, 0, 1.29, depth, w, w, 0.111)
  }
  for (let i = -2; i <= 2; i++) put(cube, wood, i * 0.251, 0.9, 2.206, 0.024, 1.64, 0.014)
  put(sphere, 0xffbf22, 0.47, 0.87, 2.25, 0.13)
  put(sphere, 0xc0a482, 0, 0.03, 2.19, 1.08, 0.177, 0.63)
  for (const a of [0, 1.03, -1.03, Math.PI]) {
    const front = a === 0,
      d = front ? 2.232 : 1.946,
      y = front ? 1.38 : 1.5,
      size = front ? 0.29 : 0.48
    const px = Math.sin(a) * d,
      pz = Math.cos(a) * d
    put(ring, wood, px, y, pz, size, size, size, 0, a)
    const window = new T.Mesh(sphere, glass)
    window.position.set(px, y, pz)
    window.rotation.y = a
    window.scale.set(size, size, 0.046)
    home.add(window)
    for (const vertical of [true, false]) {
      put(
        cube,
        trim,
        px + Math.sin(a) * 0.045,
        y,
        pz + Math.cos(a) * 0.045,
        vertical ? 0.063 : size * 2,
        vertical ? size * 2 : 0.063,
        0.08,
        0,
        a,
      )
    }
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const x = s * (2.15 + i * 0.48)
      put(cube, 0xeca461, x, 0.46, 0.74, 0.34, 0.92, 0.16)
      put(sphere, 0xffc777, x, 0.92, 0.74, 0.174, 0.09, 0.08)
      put(sphere, wood, x, 0.68, 0.827, 0.034)
    }
    for (const y of [0.29, 0.68]) put(cube, 0xc17a45, s * 3.13, y, 0.6, 2.52, 0.146, 0.14)
    for (let i = 0; i < 6; i++) {
      const x = s * (1.15 + i * 0.45)
      put(sphere, i % 2 ? 0x65b836 : 0x9aca35, x, 0.16, 1.56 - i * 0.11, 0.45, 0.34 + (i % 3) * 0.125, 0.56)
    }
    for (let i = 0; i < 3; i++) {
      const x = s * (1.46 + i * 0.5),
        h = 0.78 + i * 0.093
      for (let j = 0; j < 6; j++)
        put(
          sphere,
          i % 2 ? 0xff93ad : 0xfff5d2,
          x + 0.135 * Math.sin((j * tau) / 6),
          h + 0.135 * Math.cos((j * tau) / 6),
          1.78 - i * 0.11,
          0.11,
        )
      put(sphere, 0xffc031, x, h, 1.86 - i * 0.11, 0.117)
    }
  }
  finish()
  return home
}

export function forest(scene) {
  let seed = 921
  const rng = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const pick = (arr) => arr[Math.floor(rng() * arr.length)]
  const { put, sphere, bud, trunk, finish } = garden(scene)
  const grass = lawn(rng)
  // Keep the winding paths visible when a blanket of snow covers the lawn.
  const snowCover = { value: 0 }
  grass.material.onBeforeCompile = (shader) => {
    shader.uniforms.snowCover = snowCover
    shader.fragmentShader =
      'uniform float snowCover;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
       float meadow = smoothstep(-.05, .18, sampledDiffuseColor.g - sampledDiffuseColor.r);
       diffuseColor.rgb = mix(diffuseColor.rgb, diffuse * vec3(.79,.90,1.), snowCover * meadow * .92);`,
      )
  }
  scene.add(grass)
  const shadows = new T.Mesh(
    new T.PlaneGeometry(105, 105),
    new T.ShadowMaterial({
      color: 0x493357,
      opacity: 0.27,
      depthWrite: false,
    }),
  )
  shadows.rotation.x = -Math.PI / 2
  shadows.position.y = 0.006
  shadows.receiveShadow = true
  scene.add(shadows)
  const glass = new T.MeshLambertMaterial({ color: 0xffcf59, emissive: 0xff9f37, emissiveIntensity: 0 })
  const cottages = houses.map((args) => cottage(...args, glass))
  scene.add(...cottages)
  const leaves = [0x81bf46, 0x459962, 0x70b74c, 0x60b365, 0xb6d849]
  const petals = [0xff79ad, 0xfffcdd, 0xffe542, 0xffb5c7, 0xfef1ff, 0xd7acff]
  for (const [x, z, w] of trees) {
    const h = 5 + rng() * 6
    put(trunk, 0x925941, x, h / 2, z, w, h, w)
    for (let j = 0; j < 5; j++) {
      const a = (j * tau) / 5
      put(
        sphere,
        pick(leaves),
        x + Math.cos(a) * 1.75,
        h + rng() * 2,
        z + Math.sin(a) * 1.75,
        2.4,
        2 + rng() * 1.7,
        2.5,
      )
      put(
        sphere,
        pick(leaves),
        x + Math.cos(a) * w,
        0.27,
        z + Math.sin(a) * w,
        0.57,
        0.32 + rng() * 0.27,
        0.54,
      )
    }
  }
  for (let i = 0; i < 105; i++) {
    const a = i * 2.4,
      r = worldRadius + 6 + rng() * 9,
      x = Math.sin(a) * r,
      z = Math.cos(a) * r
    const h = 6 + rng() * 10,
      w = 0.71 + rng() * 0.75
    put(trunk, 0x916341, x, h / 2, z, w, h, w, 0, 0, rng() * 0.18 - 0.09)
    for (let j = 0; j < 5; j++) {
      put(
        sphere,
        pick(leaves),
        x + rng() * 5 - 2.5,
        h + rng() * 4 - 2,
        z + rng() * 5 - 2.5,
        2 + rng() * 2.5,
        2 + rng() * 1.7,
        3,
      )
    }
    put(sphere, 0x85bb5a, x, -0.4, z, 6, 2 + rng() * 2, 5)
    put(sphere, 0xfffefa, x * 1.8, 13 + rng() * 8, z * 1.8, 5, 2.5, 3.8)
  }
  for (let i = 0; i < 265; i++) {
    const a = i * 2.4,
      r = worldRadius + 1.65 + rng() * 2.4
    put(sphere, pick(leaves), r * Math.sin(a), 0.3, r * Math.cos(a), 1.6, 0.8 + rng() * 1.65, 1.55)
  }
  // Banked clumps of wildflowers, clover and little toadstools.
  for (let i = 0; i < 3800; i++) {
    const a = i * 2.4,
      r = i < 2300 ? 2 + rng() * 16.7 : 18.7 + rng() * 24,
      x = Math.sin(a) * r,
      z = Math.cos(a) * r
    if (onTrail(x, z, 1.3) || trails.some((t) => Math.hypot(x - t.x, z - t.z) < 4.4)) continue
    if (r < 19 && (Math.abs(r - 7.1) < 1.18 || (Math.abs(x - 0.16) < 1.46 && z > 0))) continue
    let path = false
    if (r < 19)
      for (const [hx, hz] of houses) {
        if (x * hx + z * hz > 0 && Math.abs(x * hz - z * hx) / Math.hypot(hx, hz) < 1.18) path = true
      }
    if (path) continue
    const size = 0.55 + rng() * 0.71
    put(bud, pick(leaves), x, 0.002, z, 0.284 * size, 0.084 * size, 0.222 * size)
    for (let j = -1; j <= 1; j++)
      put(
        bud,
        pick(leaves),
        x + j * 0.1,
        0.114 * size,
        z + rng() * 0.15,
        0.073 * size,
        0.19 * size,
        0.056,
        0,
        a,
        j * 0.59,
      )
    if (i % 11 === 0) {
      put(trunk, 0xffedb5, x, 0.235, z, 0.13, 0.47, 0.13)
      put(sphere, 0xfd5950, x, 0.47, z, 0.336, 0.23, 0.336)
      for (let j = 0; j < 5; j++)
        put(
          bud,
          0xffefbf,
          x + Math.cos(j * 1.26) * 0.23,
          0.618,
          z + Math.sin(j * 1.26) * 0.23,
          0.068,
          0.04,
          0.067,
        )
    } else if (i % 4 === 0) {
      const h = size * (0.31 + rng() * 0.32),
        color = pick(petals)
      put(trunk, 0x519333, x, h / 2, z, 0.028, h, 0.028)
      for (let j = 0; j < 6; j++) {
        const u = (j * tau) / 6
        const dx = Math.sin(u) * 0.124 * size,
          dy = Math.cos(u) * 0.115 * size
        put(
          bud,
          color,
          x + dx * Math.cos(a),
          h + dy,
          z - dx * Math.sin(a),
          0.091 * size,
          0.092 * size,
          0.085 * size,
        )
      }
      put(bud, 0xffb423, x, h, z, 0.105 * size)
    }
  }
  for (let i = 0; i < 150; i++) {
    const side = i % 2 ? 1 : -1
    const x = side * (1.45 + rng() * 3.04),
      z = 3.1 + rng() * 3.22
    const h = rng() * 0.24 + 0.09
    put(bud, pick(leaves), x, 0.035, z, 0.284, h * 0.41, 0.26)
    for (let j = -1; j < 2; j++)
      put(bud, pick(leaves), x + 0.08 * j, h * 0.5, z, 0.055, h * 0.75, 0.049, 0.18, 0, j * 0.57)
    if (i % 8 === 0) {
      const color = pick(petals)
      put(trunk, 0x579a37, x, h, z, 0.027, 2 * h, 0.027)
      for (let j = 0; j < 6; j++) {
        const a = (j * tau) / 6
        put(bud, color, x + 0.101 * Math.cos(a), 2 * h + 0.102 * Math.sin(a), z, 0.084, 0.093, 0.076)
      }
      put(bud, 0xffbf22, x, h * 2, z + 0.045, 0.089)
    }
  }
  const plants = finish()
  const string = new T.MeshLambertMaterial({ color: 0x9b6241 })
  const flag = new T.BufferGeometry()
  flag.setAttribute('position', new T.Float32BufferAttribute([-0.25, 0, 0, 0.25, 0, 0, 0, -0.62, 0], 3))
  flag.computeVertexNormals()
  const fabrics = [0xff8493, 0xffd55d, 0x50c5f8, 0xbd87f5, 0xff946b].map(
    (color) => new T.MeshLambertMaterial({ color, side: T.DoubleSide }),
  )
  // String bunting in geographic order, independent of Buddy numbers.
  const circle = [...houses].sort(([x, z], [u, v]) => Math.atan2(z, x) - Math.atan2(v, u))
  for (let i = 0; i < circle.length; i++) {
    const [x, z] = circle[i],
      [u, v] = circle[(i + 1) % circle.length]
    const path = new T.QuadraticBezierCurve3(
      new T.Vector3(x, 4.7, z),
      new T.Vector3((x + u) / 2, 2.42, (z + v) / 2),
      new T.Vector3(u, 4.7, v),
    )
    scene.add(new T.Mesh(new T.TubeGeometry(path, 24, 0.022, 5), string))
    for (let j = 0; j < 14; j++) {
      const pennant = new T.Mesh(flag, fabrics[j % fabrics.length])
      pennant.position.copy(path.getPoint((j + 0.5) / 14))
      pennant.rotation.y = Math.atan2(z - v, u - x)
      scene.add(pennant)
    }
  }
  const moonlight = new T.Color(0x667dcc)
  const palettes = {
    Spring: [0x81bf46, 0x459962, 0xffc7df, 0x60b365, 0xb6d849],
    Summer: leaves,
    Autumn: [0xffab32, 0xbc4531, 0xe97a28, 0xfecc4e, 0xdc6942],
    Winter: [0xe3f6ff, 0x387478, 0xb9dfef, 0x71a4a8, 0xffffff],
  }
  const dye = new Map(leaves.map((hex, i) => [hex, i]))
  let current
  function dusk(amount, season = 'Spring') {
    if (season !== current) {
      current = season
      const shades = palettes[season].map((c) => new T.Color(c))
      for (const [mesh, parts] of plants) {
        parts.forEach(([, color], i) => {
          const index = dye.get(color.getHex())
          if (index !== undefined) mesh.setColorAt(i, shades[index])
        })
        mesh.instanceColor.needsUpdate = true
      }
    }
    grass.material.color.setHex(0xffffff).lerp(moonlight, amount)
    snowCover.value = season === 'Winter' ? 1 : 0
    if (season === 'Autumn') grass.material.color.multiply(new T.Color(1.6, 0.79, 0.65))
    glass.emissiveIntensity = amount * 1.5
  }
  return { buildings: cottages, dusk }
}
