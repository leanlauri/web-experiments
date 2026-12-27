import * as T from 'three'
import { pieces } from './toys.js'

// The moon and the bedtime letters always face the camera.
function texture(draw, size = 256) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  draw(canvas.getContext('2d'))
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return map
}
function moon(ctx, x, y, r) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(r, r)
  ctx.fillStyle = '#fff4ae'
  ctx.beginPath()
  ctx.arc(0, 0, 1, 0.54, 4.87)
  ctx.bezierCurveTo(-0.53, -0.42, -0.01, 0.59, 0.86, 0.514)
  ctx.fill()
  ctx.restore()
}

export function nightSky(scene) {
  const sky = new T.Group()
  scene.add(sky)
  const map = texture((ctx) => {
    const glow = ctx.createRadialGradient(128, 128, 45, 128, 128, 125)
    glow.addColorStop(0, '#ffec9f55')
    glow.addColorStop(1, '#ffec9f00')
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, 256, 256)
    moon(ctx, 128, 128, 61)
  })
  const crescent = new T.Sprite(new T.SpriteMaterial({ map, fog: false, depthWrite: false }))
  crescent.scale.set(12, 12, 1)
  crescent.position.set(13.5, 20, -49)
  sky.add(crescent)
  const positions = []
  for (let i = 0; i < 1400; i++) {
    const a = 2.39996 * i,
      y = (i + 0.5) / 1400,
      r = Math.sqrt(1 - y * y)
    positions.push(54 * r * Math.cos(a), 54 * y, 54 * r * Math.sin(a))
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  const stars = new T.Points(
    geometry,
    new T.PointsMaterial({ size: 0.37, color: 0xfff9d5, depthWrite: false, transparent: true, fog: false }),
  )
  sky.add(stars)
  const twilight = new T.Color(0xffaf92),
    midnight = new T.Color(0x252367),
    haze = new T.Color(0x494481)
  return (amount, camera) => {
    sky.visible = amount > 0
    sky.position.copy(camera.position)
    crescent.material.opacity = stars.material.opacity = amount
    const dusk = Math.sin(amount * Math.PI)
    scene.background
      .setHex(0x89e4ff)
      .lerp(twilight, dusk * 0.75)
      .lerp(midnight, Math.sqrt(amount))
    scene.fog.color.setHex(0xfff6d5).lerp(twilight, dusk).lerp(haze, amount)
  }
}

// A second view through the existing window frame keeps the sun out at night.
export function nightWindow(home, x, y, z, width, height, round = false) {
  const map = texture((ctx) => {
    const gradient = ctx.createLinearGradient(0, 0, 0, 256)
    gradient.addColorStop(0, '#252663')
    gradient.addColorStop(1, '#9871cf')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 42; i++) {
      ctx.fillStyle = i % 3 ? '#fff5b9' : '#f6dfff'
      ctx.beginPath()
      ctx.arc((i * 71) % 256, (i * i * 31.7) % 245, 1 + (i % 3), 0, Math.PI * 2)
      ctx.fill()
    }
    moon(ctx, round ? 172 : 181, round ? 80 : 63, round ? 31 : 38)
    if (round) {
      ctx.globalCompositeOperation = 'destination-in'
      ctx.beginPath()
      ctx.arc(128, 128, 127, 0, Math.PI * 2)
      ctx.fill()
    }
  })
  const pane = new T.Mesh(
    new T.PlaneGeometry(width, height),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  )
  pane.position.set(x, y, z)
  home.add(pane)
  return pane
}

export function bedtime(home, bed) {
  const lamp = new T.PointLight(0xffb248, 0, 7, 1.58)
  lamp.position.set(-3.1, 2.38, -4.41)
  home.add(lamp)
  const shade = new T.Mesh(pieces.tub, new T.MeshStandardMaterial({ color: 0xffcd48, emissive: 0xffa229 }))
  shade.position.set(-2.91, 1.91, -5.11)
  shade.rotation.x = Math.PI
  shade.scale.set(0.51, 0.73, 0.51)
  home.add(shade)
  const zed = texture((ctx) => {
    ctx.font = 'bold 92px sans-serif'
    ctx.textAlign = 'center'
    ctx.lineJoin = 'round'
    ctx.lineWidth = 11
    ctx.strokeStyle = '#654177'
    ctx.fillStyle = '#fff8c4'
    ctx.strokeText('Z', 64, 99)
    ctx.fillText('Z', 64, 99)
  }, 128)
  const letters = Array.from({ length: 3 }, () => {
    const letter = new T.Sprite(new T.SpriteMaterial({ map: zed, depthWrite: false }))
    home.add(letter)
    return letter
  })
  return (sleeping, t, darkness, pillow = bed) => {
    const glow = darkness * (0.96 + 0.04 * Math.cos(t * 2))
    lamp.intensity = glow * 6
    shade.material.emissiveIntensity = glow
    letters.forEach((letter, i) => {
      letter.visible = sleeping
      if (!sleeping) return
      const u = (t * 0.33 + i / 3) % 1
      letter.position.set(
        pillow.x + 0.76 + 0.55 * u + 0.105 * Math.sin(u * 7),
        2.27 + 1.53 * u,
        pillow.z - 0.42,
      )
      letter.material.rotation = 0.18 * Math.sin(t * 1.6 + i)
      letter.material.opacity = Math.min(1, 8 * u, 5 * (1 - u))
      letter.scale.setScalar(0.29 + 0.36 * u)
    })
  }
}
