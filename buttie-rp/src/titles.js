import * as T from 'three'
import { pieces, rainbow, villager } from './toys.js'

const { smoothstep, lerp } = T.MathUtils
const tau = Math.PI * 2

// A short performance in the clearing. These plushies never enter the room simulation.
export function makeTitles(scene, disk) {
  const stage = new T.Group()
  stage.visible = false
  scene.add(stage)
  const buttie = rainbow(0, true)
  const butko = rainbow(1)
  const william = villager('William')
  const shadows = [disk.clone(), disk.clone(), disk.clone()]
  stage.add(buttie, butko, william, ...shadows)
  const dyes = [0xffd947, 0xff6694, 0xffeb83, 0x68e4ed, 0xff97c1].map(
    (color) => new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.3 }),
  )
  const sparkles = Array.from({ length: 28 }, (_, i) => {
    const shape = i % 3 === 1 ? pieces.cheek : pieces.star
    const gem = new T.Mesh(shape, dyes[i % 3 === 1 ? 1 : i % dyes.length])
    stage.add(gem)
    return gem
  })

  function blink(toy, closed) {
    toy.userData.eyes.awake.visible = !closed
    toy.userData.eyes.asleep.visible = closed
  }

  // A pair of ballistic hops with a soft landing between them.
  function hop(t, start, duration, height) {
    const u = (t - start) / duration
    return u > 0 && u < 1 ? 4 * height * u * (1 - u) : 0
  }
  function bounce(toy, t, landing) {
    const squash = Math.max(0, 1 - Math.abs(t - landing) / 0.13)
    const stretch = 0.016 * Math.cos(t * 5) - 0.16 * squash
    toy.scale.set(1 - stretch * 0.5, 1 + stretch, 1 - stretch * 0.5)
  }

  function pose(camera, t, ending, still) {
    stage.visible = true
    const portrait = camera.aspect < 0.82
    const approach = ending ? 1 : smoothstep(t, 0, 1.48)
    const halfWidth = portrait ? 2.16 : 2.99
    const fit = halfWidth / (Math.tan((camera.fov * Math.PI) / 360) * camera.aspect)
    const distance = Math.max(portrait ? 6.6 : 5.82, fit) + (1 - approach) * 2.65
    camera.position.set((approach - 1) * 2.1, 1.18 + 2.25 * (1 - approach), 4 + distance)
    camera.lookAt(0, 1.02 + 0.18 * (1 - approach), 4)
    camera.updateMatrixWorld()

    const bow = ending ? Math.sin(smoothstep(t, 0.45, 1.52) * Math.PI) : 0
    const spin = ending ? 1 : smoothstep(t, 0.58, 1.31)
    const jump = ending ? hop(t, 1.5, 0.67, 0.48) : hop(t, 0, 0.58, 0.54) + hop(t, 0.58, 0.78, 0.92)
    buttie.position.set(0, jump, lerp(0.8, 4, approach))
    buttie.rotation.set(
      0.38 * bow,
      (spin - 1) * tau + 0.11 * Math.sin(t * 2.7),
      0.052 * Math.sin(t * 4.8) - 0.15 * bow,
    )
    bounce(buttie, t, ending ? 2.2 : t < 0.92 ? 0.6 : 1.39)
    blink(buttie, bow > 0.6 || Math.abs(t - 2.49) < 0.09)
    const side = portrait ? 1.55 : 2.05
    const enter = ending ? 1 : smoothstep(t, 0.35, 1.58)
    butko.position.set(
      -side - (1 - enter) * 3.3,
      hop(t, ending ? 1.84 : 0.49, 0.6, 0.51) + hop(t, ending ? 2.44 : 1.09, 0.5, 0.31),
      portrait ? 2.26 : 3.31,
    )
    butko.rotation.set(0.27 * bow, 0.28 + 0.15 * Math.cos(t * 2.9), -0.11 + 0.085 * Math.cos(t * 5))
    bounce(butko, t, ending ? 2.95 : 1.6)
    butko.scale.multiplyScalar(portrait ? 0.72 : 0.83)
    blink(butko, Math.abs(t - 1.75) < 0.11)
    william.position.set(
      side + 3 * (1 - enter) + 0.15 * Math.sin(t * 3),
      0.52 + 0.17 * Math.cos(t * 5) + 0.6 * (1 - enter),
      3.48,
    )
    william.rotation.set(0.18 * bow, -0.35 + 0.19 * Math.sin(t * 3), 0.16 * Math.sin(t * 4))
    william.scale.setScalar(portrait ? 0.67 : 0.82)
    blink(william, Math.abs(t - 3.1) < 0.1)
    for (const [i, toy] of [buttie, butko, william].entries()) {
      shadows[i].position.set(toy.position.x, 0.014, toy.position.z)
      shadows[i].scale.setScalar(toy.scale.x * (1 - toy.position.y * 0.25))
    }
    // Hearts and stars rise from the landing, then flutter down around the cast.
    sparkles.forEach((gem, i) => {
      const u = (t - (ending ? 0.45 : 1.22) - (i % 7) * 0.078) / 2.82
      gem.visible = !still && u > 0 && u < 1
      if (!gem.visible) return
      const dir = i % 2 ? 1 : -1
      const x = dir * (0.78 + (i % 5) * 0.54) * (portrait ? 0.64 : 1)
      const y = 0.38 + u * (6.2 + (i % 6) * 0.83) - u * u * 10
      gem.position.set(x * (0.75 + u * 1.1), y, 2.4 + Math.sin(i * 12.3) * 1.25)
      gem.rotation.set(0.22 * Math.sin(i + t * 2), 0.7 * Math.sin(t * 4 + i), dir * (u * 4 + i * 0.84))
      gem.scale.setScalar(
        (i % 3 === 1 ? 2.25 : 0.21) * smoothstep(u, 0, 0.12) * (1 - smoothstep(u, 0.59, 0.9)),
      )
    })
    return distance
  }
  return { stage, pose }
}
