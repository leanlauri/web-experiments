import { t as localText } from './language.js'
import * as T from 'three'
import { classroom } from './school.js'
import { roomBuilder } from './interior.js'
import { twinOf } from './family.js'
import { mrsKey, playerToy, dress, pieces } from './toys.js'
import { paintingKey } from './creative.js'
import { schoolYaw, pullTime } from './attendance.js'
import {
  classmates,
  runner,
  morningBreak,
  starSpots,
  danceBeat,
  pads,
  raceSide,
  finishX,
  bubbleAt,
  bubbleCount,
  bubbleDelay,
} from './classGames.js'

const wood = 0xb76540,
  gold = 0xffce33,
  red = 0xff5569,
  mint = 0x5bddb1,
  blue = 0x5baefc,
  cream = 0xfff6cf
const colors = [red, gold, mint, blue, 0xc399ff]

export function schoolExpress(scene) {
  const fork = new T.Group()
  fork.rotation.y = schoolYaw
  scene.add(fork)
  const { put, finish } = roomBuilder(fork)
  put('slingFork', wood, 0, 0, 0, 1)
  put('disc', wood, 0, 0.62, 0, 0.33, 1.3, 0.33)
  put('disc', red, 0, 0.16, 0, 1.13, 0.32, 1.13)
  put('disc', gold, 0, 0.34, 0, 0.79, 0.09, 0.79)
  put('star', gold, 0, 1.13, 0.25, 0.71)
  for (const s of [-1, 1]) {
    put('bead', red, s * 2.45, 3.55, 0, 0.31)
    for (let i = 0; i < 3; i++)
      put('disc', i === 1 ? red : gold, s * (2.44 - 0.023 * i), 3.22 - 0.109 * i, 0, 0.243, 0.11, 0.243)
  }
  finish()
  const mat = new T.MeshStandardMaterial({ color: 0xe54271 })
  const seat = new T.Mesh(pieces.cushion, mat)
  seat.scale.set(3.92, 0.28, 1.26)
  const bands = [-1, 1].map(() => new T.Mesh(pieces.disc, new T.MeshStandardMaterial({ color: gold })))
  fork.add(seat, ...bands)
  fork.visible = false
  const up = new T.Vector3(0, 1, 0),
    end = new T.Vector3(),
    delta = new T.Vector3()
  return (p, time) => {
    fork.visible = !!p
    if (!p) return
    const age = time - p.sling.start - pullTime
    const stretch =
      age < 0
        ? 3.1 * (1 + age / pullTime) ** 2
        : Math.max(-0.55, 3.1 - age * 18) * Math.exp(-Math.max(0, age - 0.17) * 7)
    seat.position.set(0, 2.04, stretch)
    bands.forEach((band, i) => {
      const side = i ? 1 : -1
      end.set(2.45 * side, 3.54, 0)
      delta.set(side * 1.84, 2.08, stretch).sub(end)
      band.position.copy(end).addScaledVector(delta, 0.5)
      band.scale.set(0.093, delta.length(), 0.093)
      band.quaternion.setFromUnitVectors(up, delta.normalize())
    })
  }
}

// The same windows and chalkboard as the opening scene, seen from the floor.
export function makeClassroom(scene, disk) {
  classroom(scene, true)
  const teacher = mrsKey()
  teacher.position.set(0, 0.085, -2.61)
  teacher.scale.setScalar(0.97)
  scene.add(teacher)
  const { put, finish } = roomBuilder(scene)
  // Keep the floor and back wall in view on tall phones, too.
  put('panel', 0xffdfaa, 0, 16, -4.05, 32, 12, 0.31)
  for (let i = 0; i < 54; i++)
    put('panel', i % 2 ? 0xf9bd79 : 0xffcb8b, 0, -0.112, -3.3 + i * 0.68, 32, 0.21, 0.681)
  for (const [i, color] of [0x367dbd, 0x68d2df, cream, 0x83dbc7].entries()) {
    put('disc', color, 0, 0.005 + i * 0.009, 3, 8.53 - i * 0.2, 0.018, 4.65 - i * 0.16)
  }
  for (let i = 0; i < 24; i++) {
    const a = (2 * Math.PI * i) / 24
    put(
      'star',
      i % 2 ? cream : gold,
      7.62 * Math.sin(a),
      0.062,
      3 + 3.75 * Math.cos(a),
      0.32,
      0.32,
      0.11,
      -Math.PI / 2,
      a,
    )
  }
  // Pairs of desks around the running mat. The low seats and cubbies sit
  // outside its playable edge so nobody gets stuck behind a chair.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const x = side * 10.1,
        z = -0.76 + i * 2.77
      for (const dx of [-0.85, 0.85])
        for (const dz of [-0.48, 0.48]) put('panel', wood, x + dx, 0.51, z + dz, 0.14, 1.02, 0.14)
      put('cushion', wood, x, 1, z, 2.42, 0.26, 1.45)
      put('cushion', 0xffd294, x, 1.13, z, 2.46, 0.13, 1.52)
      put('panel', colors[i], x, 1.272, z, 0.97, 0.15, 0.68, 0, 0.14 * side)
      put('panel', cream, x, 1.28, z + 0.04, 0.93, 0.091, 0.66, 0, 0.14 * side)
      put('disc', colors[i + 1], x + 0.6 * side, 1.266, z + 0.15, 0.05, 0.79, 0.05, 1.31, 0, 1.59)
      put('cushion', colors[i + 1], x, 0.55, z + 1.01, 1.35, 0.27, 0.85)
      put('panel', wood, x, 0.27, z + 1.01, 1.1, 0.54, 0.67)
    }
    const x = side * 5.25
    put('panel', wood, x, 0.49, -2.86, 3.42, 0.98, 0.85)
    for (let j = 0; j < 10; j++)
      put('panel', colors[j % 5], x - 1.42 + j * 0.31, 0.49, -2.45, 0.27, 0.67 + 0.16 * Math.cos(j), 0.25)
    put('cushion', 0xffc270, x, 1.03, -2.77, 3.56, 0.14, 1.07)
  }
  for (let j = 0; j < 5; j++)
    put('bead', colors[j], -5.22 + j * 0.21, 1.38 + Math.sin(j) * 0.14, -2.77, 0.27, 0.33, 0.31)
  put('disc', red, -4.8, 1.23, -2.76, 0.39, 0.39, 0.39)
  put('cushion', wood, 5.25, 1.94, -2.87, 3.45, 1.5, 0.15)
  put('panel', cream, 5.25, 1.94, -2.77, 3.22, 1.28, 0.071)
  for (const s of [-1, 1]) put('bead', red, 5.25 + s * 1.46, 2.48, -2.68, 0.082)
  finish()

  const letter = new T.Mesh(pieces.cheek, new T.MeshBasicMaterial({ color: 0xff215c }))
  const outline = new T.Mesh(pieces.cheek, new T.MeshBasicMaterial({ color: 0xffffff }))
  outline.scale.set(1.23, 1.23, 0.6)
  outline.position.z = -0.014
  letter.scale.setScalar(11)
  letter.rotation.x = -0.64
  letter.add(outline)
  scene.add(letter)
  const paper = document.createElement('canvas')
  paper.width = 760
  paper.height = 266
  const ctx = paper.getContext('2d')
  const map = new T.CanvasTexture(paper)
  map.colorSpace = T.SRGBColorSpace
  const art = new T.Mesh(new T.PlaneGeometry(3.12, 1.1), new T.MeshBasicMaterial({ map, transparent: true }))
  art.position.set(5.25, 1.94, -2.713)
  scene.add(art)
  let lastImage
  function displayPicture() {
    const saved = localStorage.getItem(paintingKey)
    if (saved === lastImage) return
    lastImage = saved
    ctx.clearRect(0, 0, 760, 266)
    ctx.textAlign = 'center'
    ctx.font = '108px "Lilita One",sans-serif'
    ctx.fillStyle = '#ed5383'
    ctx.fillText(localText('Art club'), 380, 171, 710)
    map.needsUpdate = true
    if (!saved?.startsWith('data:image/png;base64,')) return
    const img = new Image()
    img.onload = () => {
      ctx.clearRect(0, 0, 760, 266)
      ctx.drawImage(img, 0, 0)
      map.needsUpdate = true
    }
    img.src = saved
  }
  window.addEventListener('buttie-language', () => {
    lastImage = undefined
    displayPicture()
  })
  const bench = new T.Group()
  scene.add(bench)
  const furniture = roomBuilder(bench)
  for (const x of [-1.4, 1.4]) furniture.put('panel', wood, x, 0.28, 1.25, 0.25, 0.56, 0.98)
  furniture.put('cushion', 0xea749e, 0, 0.58, 1.25, 3.75, 0.39, 1.49)
  furniture.put('cushion', 0xffb5c3, 0, 1.1, 0.66, 3.75, 1.26, 0.27)
  furniture.finish()
  // Reuse the toy shapes and round rug pieces for the class games.
  function marker(color, edge) {
    const star = new T.Mesh(pieces.star, new T.MeshBasicMaterial({ color }))
    const rim = new T.Mesh(pieces.star, new T.MeshBasicMaterial({ color: edge }))
    rim.position.z = -0.07
    rim.scale.set(1.25, 1.25, 0.6)
    star.add(rim)
    star.rotation.x = -0.62
    scene.add(star)
    return star
  }
  const tagger = marker(0xff204a, 0xffffff)
  const prizes = starSpots.map(() => marker(0xffef54, 0xde7412))
  const targets = pads.map(({ x, z, color, shape, size }) => {
    const group = new T.Group()
    group.position.set(x, 0, z)
    const rim = new T.Mesh(pieces.disc, new T.MeshBasicMaterial())
    rim.position.y = 0.069
    const pad = new T.Mesh(pieces.disc, new T.MeshBasicMaterial({ color }))
    pad.scale.set(1.33, 0.008, 1.33)
    pad.position.y = 0.076
    const symbol = new T.Mesh(pieces[shape], new T.MeshBasicMaterial())
    symbol.scale.set(size, size, 0.04)
    group.add(rim, pad, symbol)
    scene.add(group)
    return { group, rim, symbol }
  })
  const ribbons = [-1, 1].map((side) => {
    const line = new T.Group()
    const stripe = roomBuilder(line)
    for (let i = 0; i < 20; i++) {
      for (let j = 0; j < 2; j++)
        stripe.put(
          'panel',
          (i + j) % 2 ? 0x622251 : 0xffffff,
          j * 0.31 - 0.155,
          0.082,
          -1.76 + i * 0.5,
          0.31,
          0.02,
          0.5,
        )
    }
    for (const z of [-2, 8]) {
      stripe.put('disc', gold, 0, 0.79, z, 0.09, 1.58, 0.09)
      stripe.put('bead', red, 0, 1.63, z, 0.23)
    }
    stripe.finish()
    const tape = new T.Mesh(pieces.panel, new T.MeshBasicMaterial({ color: 0xffce15 }))
    tape.scale.set(0.23, 0.36, 10)
    line.position.x = side * finishX
    tape.position.z = 3
    line.add(tape)
    scene.add(line)
    return { line, tape, side }
  })
  const bubbles = Array.from({ length: bubbleCount }, (_, i) => {
    const ball = new T.Mesh(
      pieces.bead,
      new T.MeshStandardMaterial({
        color: colors[i % 5],
        transparent: true,
        opacity: 0.79,
        roughness: 0.2,
      }),
    )
    const glint = new T.Mesh(pieces.bead, new T.MeshBasicMaterial({ color: 0xffffff }))
    glint.position.set(-0.2, 0.42, 0.27)
    glint.scale.set(0.13, 0.105, 0.13)
    ball.add(glint)
    const shadow = disk.clone()
    shadow.scale.setScalar(0.44)
    scene.add(ball, shadow)
    return { ball, shadow, glint }
  })
  const spot = new T.Mesh(pieces.disc, new T.MeshBasicMaterial({ color: 0xffffff }))
  const centre = new T.Mesh(pieces.disc, new T.MeshBasicMaterial({ color: 0x008aba }))
  spot.scale.set(1.04, 0.012, 0.93)
  centre.scale.set(0.9, 1, 0.86)
  centre.position.y = 0.6
  spot.add(centre)
  scene.add(spot)
  const lights = Array.from({ length: 16 }, (_, i) => {
    const lamp = new T.Mesh(pieces.disc, new T.MeshBasicMaterial({ transparent: true, opacity: 0.72 }))
    const angle = (i * Math.PI) / 8
    lamp.position.set(3.92 * Math.cos(angle), 0.074, 2 + 1.94 * Math.sin(angle))
    scene.add(lamp)
    return lamp
  })
  let beat
  const actors = new Map()
  const nameLayer = document.querySelector('#classNames')
  const point = new T.Vector3()
  function place(id, kind, x, z, angle, speed, scale, tag, owner, seat, time, dt) {
    let a = actors.get(id)
    if (!a || a.kind !== kind) {
      if (a) {
        scene.remove(a.model, a.shadow)
        a.label?.remove()
      }
      const model = playerToy(kind, id === 'me' || id === 'twin')
      const shadow = disk.clone()
      scene.add(model, shadow)
      a = { kind, model, shadow, phase: 0 }
      if (typeof id === 'number' && id > 0) {
        a.label = document.createElement('span')
        a.label.className = 'playerTag'
        a.label.dataset.pupil = id
        nameLayer.append(a.label)
      }
      actors.set(id, a)
      model.position.set(x, 0, z)
    }
    const { model, shadow } = a
    const f = a.seen ? 1 - Math.exp(-dt * 20) : 1
    a.seen = true
    model.visible = true
    model.position.x += (x - model.position.x) * f
    model.position.z += (z - model.position.z) * f
    a.phase += speed * dt * 3.1
    const groove = beat && !beat.freeze && speed > 0
    const jump = groove
      ? 0.33 * Math.abs(Math.sin(beat.phase * Math.PI))
      : Math.min(0.18, speed * 0.046) * Math.abs(Math.sin(a.phase))
    model.position.y = seat ? 0.75 : 0.069 + jump
    model.scale.setScalar(scale)
    model.scale.y *= 1 + 0.023 * Math.sin(time * 4) + jump * 0.32
    model.rotation.y += Math.atan2(Math.sin(angle - model.rotation.y), Math.cos(angle - model.rotation.y)) * f
    model.rotation.z = 0.022 * Math.sin(time * 4) + 0.097 * Math.sin(a.phase) * Math.min(speed, 1)
    if (groove) model.rotation.z = 0.31 * Math.sin(beat.phase * Math.PI)
    if (owner) dress(model, owner)
    if (a.label && a.label.textContent !== owner.displayName) a.label.textContent = owner.displayName
    if (model.userData.eyes) {
      model.userData.eyes.awake.visible = !seat
      model.userData.eyes.asleep.visible = seat
    }
    shadow.visible = !seat
    shadow.position.set(model.position.x, 0.082, model.position.z)
    shadow.scale.setScalar(scale)
    if (tag) {
      tagger.visible = true
      tagger.position.set(model.position.x, 2.32 + 0.12 * Math.sin(time * 6), model.position.z)
      tagger.rotation.z = 0.2 * Math.sin(time * 4)
    }
    if (id === 'me') spot.position.set(model.position.x, 0.096, model.position.z)
  }
  return (frame, p, camera, aspect, dt, entering) => {
    if (entering) displayPicture()
    for (const a of actors.values()) {
      a.seen = !entering && a.model.visible
      a.model.visible = a.shadow.visible = false
    }
    const c = p.classroom
    const t = frame.time
    const sitting = !!c.until
    const room = frame.games?.[c.mode]
    teacher.rotation.y = 0.18 * Math.sin(t * 1.6)
    teacher.rotation.z = 0.046 * Math.sin(t * 3)
    const friend = room?.bots[c.recipient]
    letter.visible = !!friend
    if (friend) letter.position.set(friend.x, 2 + 0.14 * Math.sin(t * 6), friend.z)
    bench.visible = sitting
    tagger.visible = false
    spot.visible = !sitting
    targets.forEach(({ group, rim, symbol }, i) => {
      group.visible = c.mode === 'rush' && !!room
      if (!group.visible) return
      const active = i === room.target && c.round !== room.round
      const bounce = Math.sin(t * 7)
      const radius = active ? 1.65 + 0.13 * bounce : 1.43
      rim.material.color.setHex(active ? 0xfff743 : 0xffffff)
      rim.scale.set(radius, 0.008, radius)
      symbol.position.y = active ? 1.12 + 0.16 * bounce : 0.085
      symbol.rotation.x = active ? -0.62 : -Math.PI / 2
    })
    ribbons.forEach(({ line, tape, side }) => {
      line.visible = c.mode === 'race'
      tape.visible = raceSide(c.score) === side && !c.won
      tape.position.y = 0.45 + 0.13 * Math.sin(t * 7)
    })
    bubbles.forEach(({ ball, shadow, glint }, i) => {
      ball.visible = shadow.visible = false
      if (c.mode !== 'bubbles' || !room) return
      const wait = room.ready[i] - t
      const burst = wait > 0 ? Math.max(0, (bubbleDelay - wait) / 0.25) : 0
      if (burst >= 1) return
      const { x, z } = bubbleAt(i, t - room.start)
      ball.visible = true
      ball.position.set(x, 1.24 + 0.23 * Math.cos(t * 3 + i), z)
      ball.material.opacity = 0.7 * (1 - burst)
      glint.visible = wait <= 0
      ball.scale.setScalar(0.6 + 0.055 * Math.sin(t * 4 + i) + burst * 0.55)
      shadow.visible = wait <= 0
      shadow.position.set(x, 0.087, z)
    })
    beat = c.mode === 'dance' && room ? danceBeat(room, t) : null
    lights.forEach((lamp, i) => {
      lamp.visible = !!beat
      if (!beat) return
      lamp.material.color.setHex(beat.freeze ? 0x92eaff : colors[(i + beat.beat) % colors.length])
      const size = beat.freeze ? 0.32 : 0.37 + 0.105 * Math.cos(beat.phase * Math.PI * 2 + i)
      lamp.scale.set(size, 0.008, size)
    })
    prizes.forEach((star, i) => {
      star.visible = c.mode === 'hunt' && !!room && t >= room.ready[i]
      if (!star.visible) return
      star.position.set(starSpots[i].x, 0.64 + 0.12 * Math.sin(4 * t + i), starSpots[i].z)
      star.rotation.z = 0.29 * Math.sin(t * 3 + i)
      star.scale.setScalar(0.9)
    })
    const absent = morningBreak(t)?.child
    classmates.forEach((name, i) => {
      if (i === absent || room?.bots[i]?.rest) return
      const r = room?.bots[i] ?? runner(i, t)
      place(
        name,
        name,
        r.x,
        r.z,
        r.angle,
        beat?.freeze ? 0 : 3,
        0.72,
        room?.it === -1 - i,
        null,
        false,
        t,
        dt,
      )
    })
    for (const pl of frame.players) {
      if (!pl.classroom || pl.classroom.mode !== c.mode || (sitting && pl !== p)) continue
      const { x, z, angle, until } = pl.classroom
      const self = pl.id === p.id
      place(
        self ? 'me' : pl.id,
        pl.character,
        x,
        z,
        angle,
        pl.speed,
        0.79,
        room?.it === pl.id,
        pl,
        !!until,
        t,
        dt,
      )
      const side = until ? 1.5 : x > 6.7 ? -1.42 : 1.42
      place(
        self ? 'twin' : -pl.id,
        twinOf(pl.character),
        x + side,
        z - 0.14,
        angle,
        pl.speed,
        0.71,
        false,
        { ...pl, character: twinOf(pl.character) },
        !!until,
        t,
        dt,
      )
    }
    // On a portrait screen keep both finish lines visible from the start.
    const limit = c.mode === 'race' ? 17 : 14
    const h = sitting ? Math.max(3, 2.45 / aspect) : Math.max(6.78, Math.min(limit, 9.3 / aspect))
    const w = h * aspect
    const pan = sitting
      ? 0
      : c.mode === 'race'
        ? Math.sign(c.x) * Math.max(0, Math.abs(c.x) + 1.05 - w)
        : T.MathUtils.clamp(c.x, Math.min(0, w - 9.4), Math.max(0, 9.4 - w))
    Object.assign(camera, { left: -w, right: w, top: h, bottom: -h })
    camera.updateProjectionMatrix()
    camera.position.set(pan, sitting ? 5.8 : 15, 19)
    camera.lookAt(pan, sitting ? 1.55 : 1, sitting ? 1.22 : 2.31)
    camera.updateMatrixWorld()
    for (const { model, label } of actors.values()) {
      if (!label) continue
      point.copy(model.position)
      point.y += 1.94
      point.project(camera)
      label.hidden = !model.visible || Math.abs(point.x) > 0.96 || Math.abs(point.y) > 0.96
      label.style.left = (point.x + 1) * 50 + '%'
      label.style.top = (1 - point.y) * 50 + '%'
    }
  }
}
