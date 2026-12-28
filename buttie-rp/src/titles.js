import * as T from 'three'
import { classroom } from './school.js'
import { schoolLine, wakeAt } from './schoolStory.js'
import { twinOf } from './family.js'
import { dress, mrsKey, playerToy, pieces, rainbow, villager, ball } from './toys.js'

const { smoothstep, lerp } = T.MathUtils
const tau = Math.PI * 2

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

// A separate set keeps the opening and replays independent of player outfits,
// the room clock, and all other players in a running multiplayer village.
export function makeSchoolStory(scene, disk) {
  const pencil = classroom(scene)
  const twins = [0, 1].map((i) => {
    const plush = rainbow(i, true)
    const mouth = new T.Group()
    mouth.position.set(0, 0.957, 0.592)
    ball(mouth, 0x3e1931, 0, 0, 0, 0.108, 0.089, 0.025)
    ball(mouth, 0xff8196, 0, -0.042, 0.019, 0.068, 0.034, 0.009)
    plush.add(mouth)
    const shadow = disk.clone()
    scene.add(plush, shadow)
    return { plush, mouth, shadow }
  })
  const colors = [0xffd341, 0xff7492, 0xffffbd, 0x66ffe1].map(
    (color) => new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.54 }),
  )
  const stars = Array.from({ length: 34 }, (_, i) => {
    const shape = new T.Mesh(i % 4 === 1 ? pieces.cheek : pieces.star, colors[i % 4])
    scene.add(shape)
    return shape
  })
  const teacher = mrsKey()
  teacher.position.set(0, 0.01, -0.36)
  teacher.scale.setScalar(0.81)
  scene.add(teacher)
  const team = []
  return (camera, time, still, elapsed = time, pupil, classmates = []) => {
    const character = pupil?.character
    teacher.visible = !!character
    teacher.rotation.z = 0.067 * Math.sin(time * 2.7)
    const row = pupil ? [pupil, { ...pupil, character: twinOf(character) }, ...classmates] : []
    const width = Math.ceil(row.length / 2)
    const size = Math.min(0.75, 1.35 / width)
    for (const entry of team) entry.toy.visible = false
    row.forEach((child, i) => {
      if (team[i]?.kind !== child.character) {
        team[i]?.toy.removeFromParent()
        team[i] = { kind: child.character, toy: playerToy(child.character) }
        scene.add(team[i].toy)
      }
      const { toy } = team[i]
      dress(toy, child)
      toy.visible = true
      const side = i % 2 ? 1 : -1
      const column = Math.floor(i / 2)
      const x = width === 1 ? 1.63 : 0.84 + ((column + 0.5) * 3.05) / width
      const bounce = still
        ? 0
        : i < 2
          ? 0.24 * hop(time - wakeAt, 0, 0.79, 1)
          : 0.1 * Math.abs(Math.sin(time * 3 + i))
      toy.position.set(side * x, 0.03 + bounce, 0.093)
      toy.rotation.y = -side * 0.22
      toy.rotation.z = side * 0.067 * Math.cos(time * 3 + i)
      toy.scale.setScalar(size)
    })
    const awake = time >= wakeAt
    const t = still ? (awake ? wakeAt + 4.2 : 0) : time
    const u = t - wakeAt
    const line = schoolLine(t)
    const reveal = smoothstep(u, -0.24, 0.42)
    const push = smoothstep(t, 0, wakeAt - 0.13)
    const lens = Math.tan((camera.fov * Math.PI) / 360)
    const distance =
      Math.max(2.44, (width > 1 ? 4.12 : 2.61) / camera.aspect) / lens + (1 - push) * 0.81 + reveal * 0.49
    camera.position.set(
      still ? 0 : lerp(-0.88, 0.88, push) * (1 - reveal),
      1.42 + 0.38 * (1 - push),
      distance,
    )
    camera.lookAt(0, 0.65 + 0.21 * reveal, 0)
    camera.updateMatrixWorld()
    twins.forEach(({ plush, mouth, shadow }, i) => {
      const side = i ? 1 : -1
      plush.visible = !character
      const speaking = line?.speaker === 'Butty & Butko' || line?.speaker === (i ? 'Butko' : 'Butty')
      const talk = speaking && !still ? Math.sin(Math.PI * smoothstep(t, line.start, line.end)) : 0
      const beat = 0.5 + 0.5 * Math.sin(23 * elapsed + 0.7 * Math.sin(elapsed * 7) + i)
      const jumpTime = u - i * 0.136
      const height =
        hop(jumpTime, 0, 0.72, 0.78) + hop(jumpTime, 0.72, 0.51, 0.32) + hop(jumpTime, 2.25, 0.715, 0.61)
      const lean = 0.144 * (1 - reveal) + 0.089 * Math.sin(3.35 * t) * talk
      const x = side * (1.105 + 0.155 * height)
      plush.position.set(x, height, 0)
      plush.rotation.set(
        0.073 * (1 - reveal) + 0.052 * talk * Math.sin(12 * elapsed),
        -side * (0.175 + 0.226 * push * (1 - reveal) + tau * smoothstep(jumpTime, 2.23, 2.99)),
        side * (lean + height * 0.27 + 0.054 * reveal * Math.sin(4.5 * t)),
      )
      bounce(plush, jumpTime, jumpTime < 1 ? 0.735 : jumpTime < 2 ? 1.235 : 2.976)
      plush.scale.y *= 1 - 0.09 * (1 - reveal) + talk * beat * 0.028
      blink(plush, !awake || Math.abs(jumpTime - 1.42) < 0.082 || Math.abs(jumpTime - 3.86) < 0.095)
      mouth.visible = speaking && !still
      mouth.scale.y = 0.4 + beat * Math.max(0.55, talk) * 0.85
      shadow.visible = width <= 1
      shadow.position.set(character ? side * 1.63 : x, 0.014, 0)
      shadow.scale.setScalar(1 - height * 0.306)
    })
    const roll = smoothstep(u, 0.72, 2)
    pencil.position.set(0.876, 0.082 + hop(u, 0.72, 0.26, 0.088), 0.84 + 0.411 * roll)
    pencil.rotation.set(roll * 5.2, -0.195, 0, 'YXZ')
    stars.forEach((star, i) => {
      const f = (u - (i % 8) * 0.078) / 2.33
      star.visible = !still && f > 0 && f < 1
      if (!star.visible) return
      const a = i * 2.399
      star.position.set(
        (i % 2 ? 1 : -1) * (1.08 + f * 3.4 * Math.cos(a)),
        0.96 + f * (5.2 + (i % 6) * 0.75) - 8.7 * f * f,
        Math.sin(a) * 0.84 - 0.68,
      )
      star.rotation.set(0, 0.54 * Math.cos(a + u * 3), a + u * 2.4)
      star.scale.setScalar(
        (i % 4 === 1 ? 2.45 : 0.236) * smoothstep(f, 0, 0.14) * (1 - smoothstep(f, 0.52, 0.98)),
      )
    })
    return { distance, light: 1 - reveal }
  }
}
