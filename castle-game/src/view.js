import * as T from 'three'
import { buildWorld } from './world.js'
import { group, part, orb, loadModels, knight, wonkosaurus, treasure } from './models.js'
import { clamp } from './game.js'

function glowTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const ctx = c.getContext('2d'),
    g = ctx.createRadialGradient(32, 32, 1, 32, 32, 32)
  g.addColorStop(0, '#fff')
  g.addColorStop(0.4, '#ffffffaa')
  g.addColorStop(1, '#ffffff00')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 64, 64)
  return new T.CanvasTexture(c)
}

export async function makeView(canvas, game) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 100)
  const angle = 0.142
  camera.rotation.x = -angle
  const sun = new T.DirectionalLight(0xffe6be, 2.38)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 11, bottom: -11, near: 1, far: 60 })
  sun.shadow.normalBias = 0.018
  sun.shadow.bias = -0.00019
  sun.shadow.radius = 2
  const rim = new T.DirectionalLight(0xffffea, 1.28)
  rim.position.set(1, 3, -4)
  const ambient = new T.HemisphereLight(0xfffaff, 0xdac6ed, 1.65)
  scene.add(sun, sun.target, rim, ambient)
  const glow = glowTexture()
  const shadowMat = new T.MeshBasicMaterial({
    map: glow,
    transparent: true,
    color: 0x261126,
    opacity: 0.67,
    depthWrite: false,
  })
  const plane = new T.PlaneGeometry(1, 1)
  function shadow(root) {
    const mesh = new T.Mesh(plane, shadowMat)
    mesh.rotation.x = -Math.PI / 2
    root.add(mesh)
    return mesh
  }
  await loadModels()
  const hero = knight(scene)
  const shade = shadow(scene)
  const particles = [],
    shots = [],
    glints = []
  const starMat = new T.MeshBasicMaterial({ color: 0xffffcf })
  const fx = group(scene)
  for (let i = 0; i < 32; i++) {
    const spark = group(fx)
    for (const r of [0, Math.PI / 2]) {
      const ray = orb(spark, 0xfffcab, 0, 0, 0, 0.026, 0.13, 0.024)
      ray.rotation.z = r
      ray.material = starMat
      ray.castShadow = false
    }
    glints.push(spark)
  }
  for (let i = 0; i < 4; i++) shots.push(orb(fx, 0x353149, 0, 0, 0, 0.124))
  function burst(x, y, n, palette) {
    for (let i = 0; i < n; i++) {
      const obj = part(
        fx,
        i % 3 ? 'star' : 'ball',
        palette[i % palette.length],
        x,
        y + 0.6,
        0.75,
        i % 3 ? 0.172 : 0.057,
      )
      particles.push({
        obj,
        vx: Math.random() * 6 - 3,
        vy: 1 + Math.random() * 5,
        t: 0.42 + Math.random() * 0.32,
      })
    }
  }
  let world,
    sewer,
    guards,
    items,
    cx,
    cy,
    width,
    height,
    base = 0
  const sky = document.querySelector('#sky')
  function resize() {
    const aspect = innerWidth / innerHeight
    height = clamp(20 / aspect, 10.6, 14.4)
    width = height * aspect
    camera.left = -width / 2
    camera.right = width / 2
    camera.top = height / 2
    camera.bottom = -height / 2
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(2, devicePixelRatio, Math.sqrt(2950000 / (innerWidth * innerHeight))))
    renderer.setSize(innerWidth, innerHeight, false)
    sky.style.backgroundSize = aspect < 1.38 ? 'auto 100%' : '112% 100%'
  }
  resize()
  window.addEventListener('resize', resize)
  function level() {
    if (world) {
      world.traverse((m) => {
        if (m.userData.baked) m.geometry.dispose()
      })
      scene.remove(world)
    }
    particles.forEach((p) => fx.remove(p.obj))
    particles.length = 0
    world = group(scene)
    sewer = buildWorld(world, game.level, game.index)
    guards = game.enemies.map((e, i) => ({
      ...wonkosaurus(world, i % 3 === 0 && i !== 0 ? 0 : game.index),
      shade: shadow(world),
    }))
    items = game.items.map((i) => treasure(world, i))
    sky.dataset.level = game.index
    sun.color.setHex([0xffe6be, 0xffc28f, 0xfbe0ff][game.index])
    cx = cy = null
    base = 0
    sky.classList.remove('sewer')
  }
  function effect(name, obj) {
    if (name === 'level') level()
    if (['coins', 'chest', 'defeat', 'apples', 'splat', 'hurt', 'jump'].includes(name)) {
      const colors = {
        apples: [0xbfff34, 0x57ff35],
        splat: [0x51231b, 0x7d3e23],
        hurt: [0xff3355, 0xff8844],
        jump: [0xffefd7],
      }
      burst(
        obj.x,
        obj.y - (name === 'jump' ? 0.55 : 0),
        { chest: 18, defeat: 12, splat: 32, jump: 4 }[name] || 7,
        colors[name] || [0xffcd24, 0xffeb78],
      )
    }
  }
  function render(dt, t) {
    const { p, mode, flight } = game,
      playing = mode === 'play'
    const targetX = flight
      ? p.x
      : clamp(
          p.x + width * 0.173,
          Math.min(width * 0.5, game.level.end * 0.5),
          Math.max(game.level.end - width * 0.5, game.level.end * 0.5),
        )
    if (p.ground || p.grip) base = p.y
    const targetY = height * 0.272 + (flight ? p.y : clamp(base, p.y - 2.7, p.y + 1))
    const ease = flight > 0.72 ? 1 : 1 - Math.exp(-dt * (flight ? 12 : 6.5))
    cx = cx == null ? targetX : cx + (targetX - cx) * ease
    cy = cy == null ? targetY : cy + (targetY - cy) * ease
    camera.position.set(cx, cy + 35 * Math.sin(angle), 35 * Math.cos(angle))
    sun.position.set(cx - 10, cy + 17, 10)
    sun.target.position.set(cx, cy, 0)
    sky.style.backgroundPosition =
      (width < 13 ? 33 : 0) + (90 * (cx - width / 2)) / game.level.end + '% center'
    if (sewer) {
      document.body.style.setProperty('--fade', Math.max(0, 1 - Math.abs(flight - 0.72) * 13))
      sewer.visible = flight > 0.72
      for (const child of world.children) if (child !== sewer) child.visible = flight < 0.72
      sky.classList.toggle('sewer', flight > 0.72)
    }
    const walk = p.ground ? Math.min(1, Math.abs(p.vx) / 4) : 0
    const stride = Math.sin(t * 16) * walk
    hero.root.position.set(p.x, p.y, flight ? 1.54 : 0.275)
    hero.root.rotation.y = -0.935 * p.dir
    hero.root.scale.set(p.dir * 1.08, 1.08, 1.08)
    hero.root.rotation.z = flight ? -flight * Math.PI * 4 - 0.32 * flight : 0
    hero.root.visible = !(p.hurt > 0 && Math.floor(p.hurt * 14) % 2 && playing)
    hero.body.position.y = 0.019 * Math.sin(t * 3.8) + Math.abs(stride) * 0.058
    hero.head.rotation.z = Math.sin(t * 3.8) * 0.026 - 0.045 * walk
    hero.plume.rotation.z = 0.085 * Math.sin(t * 5) + walk * 0.182
    hero.plume.visible = mode !== 'win'
    hero.crown.visible = mode === 'win'
    hero.cape.rotation.z = -0.12 - 0.43 * walk - 0.111 * Math.sin(t * 7)
    hero.feet.forEach((f, i) => {
      const s = i ? 1 : -1
      f.position.x = (0.15 + stride * 0.25) * s
      f.position.y =
        0.14 +
        Math.max(0, s * stride) * 0.161 +
        (p.grip ? 0.164 * (1 + s * Math.sin(10 * t)) : !p.ground && i ? 0.14 : 0)
    })
    hero.gun.visible = game.gun && !p.grip && !flight
    hero.sword.visible = !game.gun && !p.grip && !flight
    hero.hand.rotation.z = p.grip
      ? 0.5 * Math.sin(10 * t)
      : game.gun
        ? Math.max(0, p.attack - 0.24) * 2.4
        : -0.924 - 1.4 * Math.sin((p.attack / 0.36) * Math.PI)
    hero.hand.position.y = p.grip ? 0.85 + Math.sin(10 * t) * 0.26 : 0.469
    shade.visible = !flight
    shade.position.set(p.x, game.floor(p.x, p.y) + 0.043, 0.18)
    shade.scale.set(1.63, 1.36, 1)
    guards.forEach(({ root, body, feet, shade }, i) => {
      const e = game.enemies[i]
      root.visible = shade.visible = !e.dead && flight < 0.72
      root.position.set(e.x, e.y, 0.265)
      root.rotation.y = -e.dir * 0.37
      root.scale.set(e.dir * 0.927, 0.927, 0.927)
      shade.position.set(e.x, e.y + 0.044, 0.16)
      shade.scale.set(2.34, 1.4, 1)
      body.position.y = 0.036 * Math.sin(t * 10)
      feet.forEach((f, j) => {
        const phase = t * 9 + (j === 0 || j === 3 ? 0 : Math.PI)
        f.rotation.z = 0.45 * Math.sin(phase)
        f.position.y = 0.159 + Math.max(0, Math.cos(phase)) * 0.093
      })
    })
    glints.forEach((s) => (s.visible = false))
    items.forEach((m, i) => {
      const item = game.items[i]
      if (m.userData.lid) {
        m.userData.lid.rotation.x = item.taken ? -1.98 : 0
      } else {
        m.visible = !item.taken && flight < 0.72
        m.position.y = item.y + 0.067 * Math.sin(t * 3 + i)
        m.rotation.y = item.type === 'coins' ? 0.52 * Math.sin(t * 2 + i * 0.75) : 0.162 * Math.sin(t * 2)
        const glint = glints[i]
        glint.visible = m.visible
        glint.position.set(m.position.x - 0.215, m.position.y + 0.215, 0.303)
        glint.scale.setScalar(Math.pow(Math.abs(Math.cos(i * 13 + t * 2)), 6) * 1.13)
      }
    })
    shots.forEach((s, i) => {
      const b = game.shots[i]
      s.visible = !!b
      if (b) s.position.set(b.x, b.y, 0.32)
    })
    for (let i = particles.length - 1; i >= 0; i--) {
      const v = particles[i]
      v.t -= dt
      v.obj.position.x += v.vx * dt
      v.obj.position.y += v.vy * dt
      v.vy -= 13 * dt
      v.obj.rotation.z += dt * 6
      if (v.t < 0) {
        fx.remove(v.obj)
        particles.splice(i, 1)
      }
    }
    if (mode === 'win' && Math.random() < dt * 9) burst(p.x, p.y + 1, 4, [0xffd235, 0xff7382, 0x76d9ff])
    if (p.power && playing && Math.random() < dt * 15) burst(p.x, p.y, 1, [0xc5ff38])
    renderer.render(scene, camera)
    return {
      x: ((p.x - cx) / width) * 100 + 50,
      y: 50 - (((p.y + 2.36 - cy) * Math.cos(angle)) / height) * 100,
    }
  }
  level()
  return { render, effect }
}
