import { partySlots } from './gatherings.js'
import { t as localText } from './language.js'
import {
  twinOf,
  twinName,
  siblingsOf,
  toyName,
  sleepingBags,
  familyGames,
  familyX,
  guests,
} from './family.js'
import { groupPose, siblingSpots } from './familyPose.js'
import { toothbrush } from './toys.js'
import * as T from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { loadToys, playerToy, villager, swirl, ball, dress } from './toys.js'
import { school } from './trails.js'
import { schoolYaw, pullTime, flightTime } from './attendance.js'
import { schoolExpress, makeClassroom } from './classroom.js'
import { wakeAt } from './schoolStory.js'
import { makeTitles, makeSchoolStory } from './titles.js'
import { nightSky } from './night.js'
import { forest } from './forest.js'
import { forestPose, forestShot, outdoorEffects } from './forestPlay.js'
import { woodland } from './woodland.js'
import { houses, smelly } from './village.js'
import { bedFor, doors, furniture, flight, neighbours, friendDoors, openFloor } from './house.js'
import { calendar } from './daylight.js'
import { makeHoliday } from './holiday.js'
import { makeInterior, playroomBackdrop } from './interior.js'
import { projects } from './play.js'
import { makePlayroom, playCamera } from './playroom.js'
import { homeLabel } from './profile.js'
import { icon } from './icons.js'

function light(scene) {
  const fill = new T.HemisphereLight(0xfffaff, 0xffd0c4, 1.47)
  const sun = new T.DirectionalLight(0xfff1ca, 2.29)
  sun.position.set(-6, 7, 3)
  const rim = new T.DirectionalLight(0xfffbea, 2.08)
  rim.position.set(3, 3, -7)
  scene.add(fill, sun, rim)
  const blue = new T.Color(0x889dff),
    violet = new T.Color(0xbfabff),
    indigo = new T.Color(0x735f9e)
  function dim(k) {
    fill.color.setHex(0xfffaff).lerp(violet, k)
    fill.groundColor.setHex(0xffd0c4).lerp(indigo, k)
    fill.intensity = 1.47 - 0.43 * k
    sun.color.setHex(0xfff1ca).lerp(blue, k)
    sun.intensity = 2.29 - 1.08 * k
    rim.color.setHex(0xfffbea).lerp(violet, k)
    rim.intensity = 2.08 - 0.55 * k
  }
  return { sun, dim }
}

export async function fittingRoom(canvas, outfit, rotationInput) {
  await loadToys()
  if (!canvas.isConnected) return
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(36, 1, 0.1, 10)
  let character, model
  light(scene)
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
  let previousTime = performance.now()
  let last = 0,
    yaw = -0.16,
    dragging = false
  canvas.onpointerdown = (e) => {
    dragging = true
    last = e.clientX
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove = (e) => {
    if (dragging) {
      yaw += (e.clientX - last) * 0.016
      last = e.clientX
    }
  }
  canvas.onlostpointercapture = () => {
    dragging = false
  }
  function draw(t) {
    if (!canvas.isConnected) {
      renderer.dispose()
      renderer.forceContextLoss()
      return
    }
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (canvas.width !== w * 2 || canvas.height !== h * 2) {
      renderer.setSize(w * 2, h * 2, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }
    yaw += rotationInput() * Math.min(0.1, (t - previousTime) / 1000) * 3
    previousTime = t
    if (character !== outfit.character) {
      model?.removeFromParent()
      character = outfit.character
      model = playerToy(character, true)
      scene.add(model)
      yaw = -0.16
    }
    dress(model, outfit)
    const height =
      model.userData.hat.position.y + (outfit.hat ? (outfit.hatStyle === 'Party hat' ? 0.9 : 0.55) : 0.18)
    camera.position.set(0, height / 2, (height + 0.4) / 0.65)
    model.rotation.y = yaw + Math.sin(t * 0.001) * 0.13
    model.position.y = Math.sin(t * 0.003) * 0.04
    renderer.render(scene, camera)
    requestAnimationFrame(draw)
  }
  requestAnimationFrame(draw)
}

function lens(renderer, camera) {
  // A single colour/depth render. A small spiral of taps approximates a circular aperture.
  const buffer = new T.WebGLRenderTarget(1, 1, { depthTexture: new T.DepthTexture(1, 1) })
  const quad = new FullScreenQuad(
    new T.ShaderMaterial({
      uniforms: {
        photo: { value: buffer.texture },
        depthMap: { value: buffer.depthTexture },
        aspect: { value: 1 },
        focus: { value: 5 },
        near: { value: camera.near },
        far: { value: camera.far },
      },
      vertexShader: `varying vec2 vUv;
    void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
      fragmentShader: `uniform sampler2D photo,depthMap;
    uniform float aspect, focus, near, far;
    varying vec2 vUv;
    void main(){
      float z=texture2D(depthMap,vUv).x;
      float depth=near*far/(far-z*(far-near));
      float coc=smoothstep(.55,10.,abs(depth-focus))*.006;
      coc+=.003*(1.-smoothstep(.3,1.7,depth));
      vec3 image=texture2D(photo,vUv).rgb;
      if(coc>.00028){
        vec2 ray=vec2(1.,0.);
        for(int i=1;i<=16;i++){
          ray=mat2(-.7374,.6755,-.6755,-.7374)*ray;
          image+=texture2D(photo,vUv+ray*vec2(1./aspect,1.)*sqrt(float(i)/16.)*coc).rgb;
        }
        image/=17.;
      }
      image*=1.035-.34*dot(vUv-.5,vUv-.5);
      gl_FragColor=vec4(image,1.);
      #include <colorspace_fragment>
    }`,
    }),
  )
  return (scene, focus) => {
    buffer.setSize(renderer.domElement.width, renderer.domElement.height)
    quad.material.uniforms.aspect.value = camera.aspect
    quad.material.uniforms.focus.value = focus
    renderer.setRenderTarget(buffer)
    renderer.render(scene, camera)
    renderer.setRenderTarget(null)
    quad.render(renderer)
  }
}

function softDisk() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const ctx = canvas.getContext('2d')
  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  grad.addColorStop(0, 'rgba(53,26,38,.78)')
  grad.addColorStop(0.52, 'rgba(75,34,23,.39)')
  grad.addColorStop(1, 'rgba(88,45,21,0)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 128, 128)
  const disk = new T.Mesh(
    new T.PlaneGeometry(3.41, 2.39),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(canvas),
      transparent: true,
      depthWrite: false,
    }),
  )
  disk.rotation.x = -Math.PI / 2
  return disk
}

export async function buildView(canvas) {
  await loadToys()
  const renderer = new T.WebGLRenderer({ canvas, alpha: false, antialias: true })
  const scene = new T.Scene()
  scene.background = new T.Color(0x89e4ff)
  scene.fog = new T.Fog(0xfff6d5, 11, 45)
  // Only the scenery casts into this cached map. Moving toys have soft contact shadows.
  const { sun, dim: moonlight } = light(scene)
  const sky = nightSky(scene)
  sun.position.multiplyScalar(8)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -51, right: 51, top: 51, bottom: -51, near: 1, far: 160 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.radius = 3
  sun.shadow.normalBias = 0.035
  renderer.shadowMap.enabled = true
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  const camera = new T.PerspectiveCamera(49, 1, 0.09, 72)
  const photo = lens(renderer, camera)
  const { buildings, dusk } = forest(scene)
  const animateWoods = woodland(scene)
  const animateOutings = outdoorEffects(scene)
  const indoors = new T.Scene()
  const roomCamera = new T.OrthographicCamera(-10, 10, 7, -7, 0.1, 80)
  const { sun: roomSun, dim: roomLight } = light(indoors)
  roomSun.position.set(-5, 14, 7)
  roomSun.castShadow = true
  Object.assign(roomSun.shadow.camera, { left: -23, right: 29, top: 23, bottom: -22, near: 0.1, far: 48 })
  roomSun.shadow.camera.updateProjectionMatrix()
  roomSun.shadow.mapSize.set(2048, 2048)
  roomSun.shadow.radius = 3.5
  roomSun.shadow.normalBias = 0.026
  indoors.background = playroomBackdrop()
  const interior = makeInterior()
  indoors.add(interior.home)
  let bedsideTarget
  let inside = false,
    inPlayroom = false
  const disk = softDisk()
  const titles = makeTitles(scene, disk)
  const sling = schoolExpress(scene)
  const gym = new T.Scene()
  const holiday = new T.Scene()
  const holidayLight = light(holiday)
  holidayLight.sun.position.set(-5, 14, 7)
  holidayLight.sun.castShadow = true
  Object.assign(holidayLight.sun.shadow.camera, {
    left: -15,
    right: 15,
    top: 15,
    bottom: -15,
    near: 1,
    far: 40,
  })
  holidayLight.sun.shadow.camera.updateProjectionMatrix()
  holidayLight.sun.shadow.normalBias = 0.035
  holidayLight.sun.shadow.mapSize.set(1024, 1024)
  let trip, showHoliday
  gym.background = indoors.background
  light(gym)
  let playClass,
    inClass = false
  const classroom = new T.Scene()
  classroom.background = new T.Color(0xffdfaa)
  const schoolLight = light(classroom)
  const key = schoolLight.sun
  key.position.set(-5, 9, 4)
  key.castShadow = true
  Object.assign(key.shadow.camera, { left: -7, right: 7, bottom: -5, top: 6, near: 1, far: 24 })
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.mapSize.set(1024, 1024)
  key.shadow.normalBias = 0.019
  key.shadow.radius = 3
  const story = makeSchoolStory(classroom, disk)
  function showSchool(t, still, elapsed) {
    resize()
    const { distance, light } = story(camera, t, still, elapsed)
    schoolLight.dim(light * 0.51)
    if (!key.shadow.map) renderer.shadowMap.needsUpdate = true
    photo(classroom, distance)
  }
  function showLesson(now, cheer, panelHeight, pupil, pupils) {
    resize()
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    const age = (now - cheer) / 1000
    const t = age >= 0 && age < 2.1 ? wakeAt + 0.45 + age : 12 + now / 1000
    const available = Math.max(0.35, 1 - panelHeight / innerHeight - 0.05)
    camera.setViewOffset(
      innerWidth,
      innerHeight,
      0,
      innerHeight * (1 - available) * 0.46,
      innerWidth,
      innerHeight,
    )
    const { distance } = story(camera, t, still, t, pupil, pupils)
    camera.position.z += Math.max(0, 2.1 / available / Math.tan((camera.fov * Math.PI) / 360) - distance)
    camera.updateMatrixWorld()
    schoolLight.dim(0)
    if (!key.shadow.map) renderer.shadowMap.needsUpdate = true
    photo(classroom, camera.position.z)
    camera.clearViewOffset()
  }
  const playroom = makePlayroom()
  indoors.add(playroom.home)
  playroom.home.visible = false
  const shade = disk.clone()
  shade.rotation.x = -Math.PI / 2
  shade.scale.set(7.5, 9, 1)
  shade.position.y = -0.83
  indoors.add(shade)
  const cast = new Map(),
    particles = []
  const labels = document.querySelector('#labels')
  const thoughts = [0, 1].map(() => {
    const bubble = document.createElement('span')
    bubble.className = 'thought'
    bubble.hidden = true
    labels.append(bubble)
    return bubble
  })
  function showThoughts(p, cam, time) {
    const food = ['taco', 'pancakes', 'berry', 'cupcake'].includes(p.activity)
    const idea =
      p.thinking > time ? projects[p.idea].icon : food ? p.activity : p.twin.happy > 0 ? 'heart' : null
    thoughts.forEach((bubble, i) => {
      const actor = cast.get(i ? -p.id : p.id)
      bubble.hidden = true
      if (!idea || !actor.model.visible) return
      spot.copy(actor.model.position)
      spot.y += (actor.model.userData.hat.position.y + (p.hat ? 0.98 : 0.42)) * actor.model.scale.y
      spot.project(cam)
      if (Math.abs(spot.x) > 1 || Math.abs(spot.y) > 1 || spot.z > 1) return
      actor.label.hidden = true
      bubble.hidden = false
      if (bubble.dataset.idea !== idea) {
        bubble.innerHTML = icon(idea)
        bubble.dataset.idea = idea
      }
      bubble.style.transform = `translate(${((spot.x + 1) * innerWidth) / 2}px,${((1 - spot.y) * innerHeight) / 2}px) translate(-50%,-100%)`
    })
  }
  const signs = houses.map((_, i) => {
    const plaque = document.createElement('span')
    plaque.className = i >= doors.length ? 'plaque friend' : 'plaque'
    plaque.innerHTML = icon('house') + '<span></span>'
    plaque.hidden = true
    labels.append(plaque)
    return plaque
  })
  const spot = new T.Vector3()
  const poo = swirl()
  const fleck = new T.Mesh(new T.IcosahedronGeometry(0.05, 0), new T.MeshBasicMaterial({ color: 0xfff3a5 }))
  const motes = new T.InstancedMesh(fleck.geometry, fleck.material, 125)
  const transform = new T.Object3D()
  scene.add(motes)

  function addActor(key, model) {
    const shadow = disk.clone()
    const label = document.createElement('span')
    label.className = 'name'
    labels.append(label)
    const actor = { model, shadow, label, phase: 0, fresh: true }
    cast.set(key, actor)
    scene.add(model, shadow)
    return actor
  }
  function playerActor(player, self) {
    let actor = cast.get(player.id)
    if (actor && actor.character === player.character) return actor
    const model = playerToy(player.character, self)
    if (actor) {
      // Keep the current room, motion and effects when swapping plushies.
      model.position.copy(actor.model.position)
      model.rotation.copy(actor.model.rotation)
      actor.model.parent.add(model)
      actor.model.removeFromParent()
      actor.model = model
    } else actor = addActor(player.id, model)
    actor.character = player.character
    if (self && player.id > 0) canvas.setAttribute('aria-label', localText('Playing as ' + player.character))
    return actor
  }

  function twinActor(p, own) {
    return playerActor({ id: -p.id, character: twinOf(p.character) }, own)
  }
  function drawTwin(p, dt, t, own, time) {
    drawActor(
      { ...p, ...p.twin, character: twinOf(p.character), displayName: twinName(p.character), id: -p.id },
      twinActor(p, own),
      dt,
      t,
      own && (inside || !!p.outing),
      time,
      p,
    )
  }
  function remove(key) {
    const { model, shadow, label } = cast.get(key)
    label.remove()
    model.removeFromParent()
    shadow.removeFromParent()
    cast.delete(key)
  }
  function drawHost(p, dt, t, time) {
    const name = neighbours[p.visit]?.name || (guests.includes(p.camp?.guest) && p.camp.guest)
    let host = cast.get('host')
    if (host && host.name !== name) {
      remove('host')
      host = null
    }
    if (!name) return
    if (!host) {
      host = addActor('host', playerToy(name))
      host.name = name
      indoors.add(host.model, host.shadow)
    }
    // Take the spare spot beside the twins, or sit with them on the furniture.
    const side = p.twin.x > p.x ? -1 : 1
    let x = 0,
      z = 0.3
    for (const [dx, dz] of [
      [side * 2, -0.36],
      [0, -1.85],
      [0, 1.85],
      [-side * 2, 0],
    ]) {
      if (
        !openFloor(p.x + dx, p.z + dz, p.playroom) ||
        Math.hypot(p.x + dx - p.twin.x, p.z + dz - p.twin.z) < 1.48
      )
        continue
      x = p.x + dx
      z = p.z + dz
      break
    }
    if (!p.playroom && p.x >= familyX - 1.6 && p.x <= familyX + 1.6 && p.z >= 1.8) {
      x = (p.x + p.twin.x) / 2
      z = p.z - 2.25
    }
    if (['book', 'box', 'craft', 'quiet', 'catch'].includes(p.activity)) {
      x = 0
      z = -1.85
    }
    if (p.activity === 'blocks') {
      x = -3.6
      z = 0.85
    }
    const activity = ['wash', 'flush'].includes(p.activity) ? '' : p.activity
    drawActor(
      {
        name,
        x: activity === 'sleep' ? p.x : x,
        z,
        angle: activity ? 0 : -side * 0.42,
        host: true,
        visit: p.visit,
        activity,
        speed: p.speed,
        playroom: p.playroom,
        toys: p.toys,
        happy: !activity && p.visitKind !== 'visit',
      },
      host,
      dt,
      t,
      true,
      time,
      p,
    )
    return { x, z }
  }
  const extraKeys = ['sibling0', 'sibling1']
  function drawSiblings(p, space, dt, t, time, yaw, host, moved = false) {
    const pair = siblingsOf(p.character)
    const positions = siblingSpots(p, yaw, host)
    for (const [i, key] of extraKeys.entries()) {
      const character = pair[i]
      const actor = playerActor({ id: key, character }, false)
      const { model, shadow, label } = actor
      const position = positions[i]
      if (model.parent !== space) {
        space.add(model, shadow)
        actor.fresh = true
      }
      if (p.sling) {
        model.visible = shadow.visible = false
        label.hidden = true
        continue
      }
      if (moved || Math.hypot(model.position.x - position.x, model.position.z - position.z) > 7)
        actor.fresh = true
      drawActor(
        {
          character,
          slot: i * 4,
          playroom: p.playroom,
          trip: p.trip,
          activity: p.activity === 'flush' ? '' : p.activity,
          angle: p.angle,
          speed: p.speed,
          happy: p.twin.happy,
          y: p.y,
          ...position,
        },
        actor,
        dt,
        t,
        true,
        time,
        p,
      )
      if (label.textContent !== toyName(character)) label.textContent = toyName(character)
    }
  }
  function familyNames(p) {
    if (p.playroom || p.activity || !thoughts[0].hidden) return
    const names = [twinName(p.character), ...siblingsOf(p.character).map(toyName)]
    const keys = [-p.id, ...extraKeys, 'host']
    const used = []
    for (const [i, key] of keys.entries()) {
      const actor = cast.get(key)
      if (!actor?.model.visible) continue
      const { model, label } = actor
      const name = names[i] || actor.name
      spot.copy(model.position)
      spot.y += (model.userData.hat.position.y + 0.27) * model.scale.y
      spot.project(roomCamera)
      const x = ((spot.x + 1) * innerWidth) / 2,
        y = ((1 - spot.y) * innerHeight) / 2
      if (
        x < 33 ||
        x > innerWidth - 33 ||
        y < 68 ||
        y > innerHeight - 86 ||
        used.some((pos) => Math.abs(pos.x - x) < 64 && Math.abs(pos.y - y) < 20)
      )
        continue
      used.push({ x, y })
      label.hidden = false
      if (label.textContent !== name) label.textContent = name
      label.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`
    }
  }
  function effect(e) {
    if (!['fart', 'poop', 'stink'].includes(e.action)) return
    const actor = cast.get(inside && guestKeys.has('guest:' + e.id) ? 'guest:' + e.id : e.id)
    if (!actor) return
    actor.squash = 0.43
    if (e.action === 'stink') {
      for (let i = 0; i < 15; i++) {
        const angle = i * 2.4
        const obj = new T.Group()
        ball(obj, i % 2 ? 0xc2fa60 : 0x86efac, 0, 0, 0, 0.1 + (i % 3) * 0.026)
        ball(obj, 0xfaffdf, -0.035, 0.058, 0.077, 0.036)
        const velocity = new T.Vector3(Math.sin(angle), 0, Math.cos(angle))
        obj.position.copy(actor.model.position).addScaledVector(velocity, 0.76)
        obj.position.y += 0.24 + (i % 4) * 0.18
        velocity.multiplyScalar(0.58)
        velocity.y = 0.67 + (i % 5) * 0.21
        particles.push({ obj, age: 0, ttl: 1.55, velocity, puff: true })
        actor.model.parent.add(obj)
      }
      return
    }
    const x = e.x - 0.74 * Math.sin(e.angle) + 1.27 * Math.cos(e.angle)
    const z = e.z - 0.74 * Math.cos(e.angle) - 1.27 * Math.sin(e.angle)
    if (e.action === 'poop') {
      const toy = poo.clone()
      toy.position.set(x, 0, z)
      const shadow = disk.clone()
      shadow.scale.setScalar(0.41)
      shadow.position.y = 0.018
      toy.add(shadow)
      actor.model.parent.add(toy)
      particles.push({ obj: toy, age: 0, ttl: 5, poop: true })
    }
    for (let i = 0; i < 22; i++) {
      const puff = i < 9 && e.action === 'fart'
      const obj = new T.Group()
      if (puff) ball(obj, i % 2 ? 0xbaf584 : 0xd9ff9c, 0, 0, 0, 0.305)
      else ball(obj, [0xff629a, 0xffe536, 0x55eac9, 0xc389ff][i % 4], 0, 0, 0, 0.034, 0.105, 0.043)
      obj.position.set(x, 0.45 + e.y, z)
      const velocity = new T.Vector3(
        Math.random() - 0.5,
        0.2 + Math.random(),
        Math.random() - 0.5,
      ).multiplyScalar(puff ? 1.65 : 3)
      particles.push({ obj, age: 0, ttl: 0.8 + Math.random() * 0.86, velocity, puff })
      actor.model.parent.add(obj)
    }
  }
  const tags = []
  function drawActor(data, actor, dt, t, self, time, owner = data) {
    const { model, shadow, label } = actor
    const blend = actor.fresh ? 1 : 1 - Math.exp(-dt * 17)
    actor.phase += dt * (data.speed * 3.2)
    actor.squash = Math.max(0, (actor.squash || 0) - dt)
    const hop = data.happy && !data.scared ? 0.15 * Math.abs(Math.sin(t * 7)) : 0
    const bounce = Math.abs(Math.sin(actor.phase)) * Math.min(0.22, data.speed * 0.07) + hop
    const hover = (data.name || data.character) === 'William' ? 0.42 + 0.13 * Math.cos(t * 3) : 0
    const twin = data.id < 0
    const slot =
      data.slot ??
      (partyIds && data.id > 0
        ? partySlots[partyIds.indexOf(data.id)]
        : data.host || (partyIds && twin)
          ? 2
          : twin
            ? 3
            : 1)
    const pose =
      partyIds && data.activity === 'blocks'
        ? { x: -3.1 + (slot % 3) * 1.33, y: 0.14, z: slot < 3 ? 1.05 : 3.13, angle: -0.3, scale: 0.62 }
        : data.outing
          ? forestPose(owner, time, twin)
          : groupPose(owner, slot, time)
    const seat =
      data.activity === 'sleep'
        ? bedFor(owner)
        : data.activity && furniture.find((item) => item.action === data.activity && item.y)
    const together = seat && data.activity !== 'flush'
    const trio = together && (owner.visit !== undefined || owner.camp?.guest) && data.activity !== 'wash'
    const size =
      pose?.scale ??
      data.scale ??
      (trio
        ? data.activity === 'sit'
          ? 0.67
          : 0.51
        : together
          ? data.activity === 'sit'
            ? 0.96
            : 0.77
          : 1)
    if (pose) spot.set(pose.x, pose.y, pose.z)
    else if (data.slot !== undefined)
      spot.set(data.x, (data.y || 0) + bounce + (data.playroom ? 0.133 : 0), data.z)
    else if (together)
      spot.set(seat.x + (data.host ? 0 : twin ? 1 : -1) * size * (trio ? 1.99 : 1), seat.y, seat.z)
    else if (seat && !twin) spot.set(seat.x, seat.y, seat.z)
    else
      spot.set(
        data.x,
        (data.y || 0) + bounce + (data.activity === 'quiet' ? 0 : hover) + (data.playroom ? 0.133 : 0),
        data.z,
      )
    if (twin && data.activity === 'catch')
      spot.y += 0.245 * Math.max(0, 1 - Math.abs(data.ballAt - time - flight) * 5)
    if (data.sling) {
      const offset = twin ? 0.98 : -0.98
      spot.set(owner.x + offset * Math.cos(schoolYaw), owner.y, owner.z - offset * Math.sin(schoolYaw))
    }
    model.position.lerp(spot, pose || data.sling ? 1 : blend)
    const turn = (pose ? pose.angle : data.angle) - model.rotation.y
    model.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * blend
    model.rotation.z = 0.025 * Math.sin(t * 2.7) + Math.sin(actor.phase) * Math.min(0.155, data.speed * 0.04)
    const quiet = data.activity === 'quiet' || data.outing?.kind === 'blanket'
    if (quiet) model.rotation.z = twin ? 0.148 : -0.148
    const sleeping = data.activity === 'sleep'
    model.rotation.x += ((sleeping ? -1.28 : (pose?.lean ?? 0)) - model.rotation.x) * blend
    if (model.userData.eyes) {
      model.userData.eyes.awake.visible = !sleeping && !quiet
      model.userData.eyes.asleep.visible = sleeping || quiet
    }
    if (sleeping) {
      model.position.z += blend * 0.58
      model.position.y += blend * 0.04 * Math.sin(t * 2.35)
    }
    const stretch = 0.016 * Math.sin(t * 3.1) + bounce * 0.24 - 0.14 * Math.sin(actor.squash * 14.6)
    model.scale.set(1 - stretch * 0.5, 1 + stretch, 1 - stretch * 0.5).multiplyScalar(size)
    if (data.activity === 'brush') {
      if (!model.userData.brush) {
        model.userData.brush = toothbrush()
        model.add(model.userData.brush)
      }
      const brush = model.userData.brush
      const [y, z] = {
        Bear: [1.49, 0.64],
        William: [1.16, 0.5],
        Ferrandina: [1.35, 0.61],
        Zip: [1.04, 0.55],
        Snorlax: [1.32, 0.94],
        'Bao Bun': [0.57, 0.736],
      }[data.character] ?? [0.79, 0.67]
      brush.position.set(0.13 + 0.12 * Math.sin(time * 19), y + 0.025 * Math.cos(time * 15), z)
      brush.rotation.z = -0.23 + 0.085 * Math.cos(time * 19)
    }
    if (model.userData.brush) model.userData.brush.visible = data.activity === 'brush'
    if (model.userData.hat) {
      if (data.id) dress(model, data)
      model.userData.hat.rotation.z = -0.13 + 0.15 * Math.sin(t * 5 + actor.phase)
    }
    shadow.position.set(model.position.x, data.trip ? 0.06 : inside ? 0.139 : 0.012, model.position.z)
    shadow.rotation.z = model.rotation.y
    shadow.scale.setScalar(size * Math.max(0.3, 1 - (data.y || 0) * 0.33))
    actor.fresh = false
    if (self) {
      label.hidden = true
      // The five seats go to visiting players first, then the player's family.
      if (
        partyIds &&
        pose &&
        (twin || data.slot !== undefined) &&
        partyIds.some((_, i) => partySlots[i] === slot)
      ) {
        model.visible = shadow.visible = false
        return
      }
      model.visible = true
      shadow.visible = !seat && (!pose || !!data.outing)
      return
    }
    const tall = ['Ferrandina', 'Snorlax', 'Bear'].includes(data.name || data.character)
    const height = (tall ? 2.54 : 2.22) + (data.hat ? 0.43 : 0)
    spot.copy(model.position)
    spot.y += height
    spot.project(camera)
    const outside = Math.abs(spot.x) > 0.42 / camera.aspect || spot.y > 0.37
    const range = model.position.distanceTo(camera.position)
    model.visible = self || (range > 1.8 && (range > 5.3 || Math.abs(spot.x) * camera.aspect > 0.29))
    shadow.visible = model.visible && (!pose || !!data.outing)
    const show =
      !self &&
      range < 19 &&
      model.visible &&
      outside &&
      spot.z < 1 &&
      spot.z > 0 &&
      Math.abs(spot.x) < 1 - 80 / innerWidth
    label.hidden = !show
    if (show) {
      tags.push({ label, range, x: spot.x, y: spot.y })
      const text = data.name ? data.name + (data.scared ? ' !' : data.happy ? ' ♥' : '') : data.displayName
      if (label.textContent !== text) label.textContent = text
      label.style.color = data.scared ? '#ffdc62' : data.happy ? '#ffb1d5' : 'white'
      label.style.transform =
        'translate(' +
        ((spot.x + 1) * innerWidth) / 2 +
        'px,' +
        ((1 - spot.y) * innerHeight) / 2 +
        'px) translate(-50%,-50%)'
    }
  }
  let bedside = 0,
    roomShot
  function resize() {
    if (canvas.clientWidth !== renderer.widthCSS || canvas.clientHeight !== renderer.heightCSS) {
      renderer.widthCSS = canvas.clientWidth
      renderer.heightCSS = canvas.clientHeight
      renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6, Math.sqrt(1850000 / (innerWidth * innerHeight))))
      renderer.setSize(innerWidth, innerHeight, false)
      camera.aspect = innerWidth / innerHeight
      camera.fov = camera.aspect < 0.82 ? 63 : 49
      camera.updateProjectionMatrix()
    }
  }
  function showTitles(t, ending, still) {
    resize()
    if (!titles.stage.visible) {
      renderer.shadowMap.needsUpdate = true
      // The cottage directly behind the camera can clip the opening shot on tall screens.
      buildings.forEach((house, i) => {
        house.visible = houses[i][1] < 12
      })
      motes.visible = false
    }
    const distance = titles.pose(camera, still ? 3.5 : t, ending, still)
    const darkness = ending ? 0.64 : 0
    moonlight(darkness)
    dusk(darkness)
    sky(darkness, camera)
    photo(scene, distance)
  }
  let partyIds
  const guestKeys = new Set()
  function drawGuests(guests, dt, t, time) {
    for (const pl of guests) {
      const key = 'guest:' + pl.id
      const actor = playerActor({ ...pl, id: key }, false)
      guestKeys.add(key)
      if (actor.model.parent !== indoors) indoors.add(actor.model, actor.shadow)
      if (Math.hypot(pl.x - actor.model.position.x, pl.z - actor.model.position.z) > 8) actor.fresh = true
      drawActor(pl, actor, dt, t, true, time)
      const { model, label } = actor
      spot.copy(model.position)
      spot.y +=
        (pl.activity === 'sleep' ? 2.64 : model.userData.hat.position.y + (pl.hat ? 0.8 : 0.32)) *
        model.scale.y
      spot.project(roomCamera)
      label.hidden = Math.abs(spot.x) > 0.98 || Math.abs(spot.y) > 0.94
      label.className = 'playerTag'
      label.dataset.guest = pl.id
      if (label.textContent !== pl.displayName) label.textContent = pl.displayName
      label.style.left = (spot.x + 1) * 50 + '%'
      label.style.top = (1 - spot.y) * 50 + '%'
    }
  }
  function render(frame, id, yaw, pitch, dt, t, darkness) {
    const p = frame.players.find((v) => v.id === id)
    if (!p) return
    partyIds = frame.social?.party?.ids
    const guestsHere = partyIds
      ? frame.players.filter((pl) => pl.id !== id && partyIds.includes(pl.id) && pl.playroom === p.playroom)
      : []
    for (const key of guestKeys)
      if (!guestsHere.some((pl) => 'guest:' + pl.id === key)) {
        remove(key)
        guestKeys.delete(key)
      }
    resize()
    titles.stage.visible = false
    motes.visible = true
    if (trip !== p.trip) {
      reset()
      trip = p.trip
    }
    if (trip) {
      showHoliday ??= makeHoliday(holiday)
      holidayLight.dim(darkness)
      if (showHoliday(p, frame.time, roomCamera, camera.aspect, t)) renderer.shadowMap.needsUpdate = true
      const visitors = frame.players.filter((pl) => pl.trip === trip)
      for (const key of cast.keys())
        if (typeof key === 'number' && !visitors.some((pl) => pl.id === Math.abs(key))) remove(key)
      for (const pl of visitors) {
        const actor = playerActor(pl, pl.id === id)
        const twin = twinActor(pl, pl.id === id)
        if (actor.model.parent !== holiday) holiday.add(actor.model, actor.shadow, twin.model, twin.shadow)
        drawActor(pl, actor, dt, t, true, frame.time)
        drawActor(
          { ...pl, ...pl.twin, id: -pl.id, character: twinOf(pl.character) },
          twin,
          dt,
          t,
          true,
          frame.time,
        )
        if (pl.id !== id) {
          spot.copy(actor.model.position)
          spot.y += 2.5
          spot.project(roomCamera)
          actor.label.textContent = pl.displayName
          actor.label.hidden = Math.abs(spot.x) > 0.9
          actor.label.style.transform = `translate(${((spot.x + 1) * innerWidth) / 2}px, ${((1 - spot.y) * innerHeight) / 2}px) translate(-50%,-100%)`
        }
      }
      drawSiblings(p, holiday, dt, t, frame.time, 0)
      renderer.render(holiday, roomCamera)
      frame.events.length = 0
      return
    }
    const { season } = calendar(frame.time)
    const entering = !!p.classroom !== inClass
    inClass = !!p.classroom
    const passenger = p.sling ? p : frame.players.find((pl) => pl.sling)
    sling(passenger, frame.time)
    if (inClass) {
      playClass ??= makeClassroom(gym, disk)
      playClass(frame, p, roomCamera, camera.aspect, dt, entering)
      renderer.render(gym, roomCamera)
      frame.events.length = 0
      return
    }
    const me = playerActor(p, true)
    if (entering) me.fresh = true
    if (p.inside !== inside || inPlayroom !== p.playroom || me.fresh) {
      inPlayroom = p.playroom
      playroom.home.visible = inPlayroom
      interior.home.visible = !inPlayroom
      inside = p.inside
      bedside = 0
      const space = inside ? indoors : scene
      const buddy = twinActor(p, true)
      space.add(me.model, me.shadow, buddy.model, buddy.shadow)
      buddy.fresh = true
      roomShot = null
      me.fresh = true
      renderer.shadowMap.needsUpdate = true
      for (const { obj } of particles) obj.removeFromParent()
      particles.length = 0
      for (const actor of cast.values()) actor.label.hidden = true
      for (const sign of signs) sign.hidden = true
    }
    for (const e of frame.events) {
      if (
        ['room', 'door', 'calendar', 'porch', 'return', 'trail', 'village', 'goSchool', 'yard'].includes(
          e.action,
        ) &&
        cast.has(e.id)
      ) {
        cast.get(e.id).fresh = true
        if (cast.has(-e.id)) cast.get(-e.id).fresh = true
      }
    }
    const changedRoom = me.fresh
    drawActor(p, me, dt, t, true, frame.time)
    const hostPosition = drawHost(p, dt, t, frame.time)
    drawSiblings(
      p,
      inside ? indoors : scene,
      dt,
      t,
      frame.time,
      yaw,
      hostPosition || guestsHere[0],
      changedRoom,
    )
    if (inside) drawTwin(p, dt, t, true, frame.time)
    const { x, z } = p.outing ? p : me.model.position
    // Frame the school facade and keep the twins above the action buttons.
    const towardsSchool = -(school.ux * Math.sin(yaw) + school.uz * Math.cos(yaw))
    const schoolView =
      T.MathUtils.smoothstep(towardsSchool, 0.65, 0.99) *
      (1 - T.MathUtils.smoothstep(Math.hypot(x - school.x, z - school.z), 6, 16))
    const followDistance = Math.max(
      5.86,
      Math.min(16, 3.77 / (Math.tan((camera.fov * Math.PI) / 360) * camera.aspect)),
    )
    const shot = p.outing && forestShot(p, camera.aspect)
    const dist = shot?.dist ?? T.MathUtils.lerp(followDistance, 9.43, schoolView)
    if (!inside) {
      if (p.sling) yaw = schoolYaw
      animateWoods(t, x, z, yaw, dist, frame)
      animateOutings(frame.players, frame.time)
      const height =
        (camera.aspect < 0.82 ? 1.67 : 1.14) +
        pitch +
        p.y * 0.38 +
        1.05 * T.MathUtils.smoothstep(Math.hypot(x, z), 14, 20)
      const offset = shot ? 0 : 0.49 * (1 - T.MathUtils.smoothstep(camera.aspect, 1.49, 2.01))
      const partner = p.twin
      const cx = T.MathUtils.lerp(x, partner.x, offset),
        cz = T.MathUtils.lerp(z, partner.z, offset)
      camera.position.set(
        cx + Math.sin(yaw) * dist,
        shot ? shot.height + pitch : height + schoolView * 0.66,
        cz + Math.cos(yaw) * dist,
      )
      camera.lookAt(cx, shot?.aim ?? 1.46 + p.y * 0.38 + schoolView * 0.54, cz)
      if (p.sling) {
        const u = T.MathUtils.clamp((frame.time - p.sling.start - pullTime) / flightTime, 0, 1)
        const offset = matchMedia('(prefers-reduced-motion: reduce)').matches
          ? 0
          : Math.cos(u * Math.PI) * 0.52 * (1 - u)
        const distance = Math.max(9, 4.7 / camera.aspect)
        camera.position.set(
          p.x + Math.sin(yaw + offset) * distance,
          p.y + 3 + 2 * Math.sin(Math.PI * u),
          p.z + Math.cos(yaw + offset) * distance,
        )
        camera.lookAt(p.x, p.y + 0.74, p.z)
      }
      camera.updateMatrixWorld()
      moonlight(darkness)
      dusk(darkness, season)
      sky(darkness, camera)
      const plaques = []
      buildings.forEach((building, i) => {
        const [hx, hz, r] = houses[i]
        const along = (hx - x) * Math.sin(yaw) + (hz - z) * Math.cos(yaw)
        const across = (hx - x) * Math.cos(yaw) - (hz - z) * Math.sin(yaw)
        // Tall roofs and the fences on either side can block the camera
        // when looking through the first row towards a friend's porch.
        building.visible = along < -0.5 || along > dist + r * 1.5 || Math.abs(across) > r * 2.85
        const sign = signs[i],
          door = doors[i] ?? friendDoors[i - doors.length]
        const resident = neighbours[i - doors.length]
        const occupant = frame.players.find((pl) => pl.id === i + 1)
        const range = Math.hypot(x - hx, z - hz)
        const signHeight = r * 1.32 + T.MathUtils.smoothstep(range, 5, 12) * 3.11
        spot.set(door.x - Math.sin(door.angle) * 1.12, signHeight, door.z - Math.cos(door.angle) * 1.12)
        const facing =
          (camera.position.x - hx) * Math.sin(door.angle) + (camera.position.z - hz) * Math.cos(door.angle)
        spot.project(camera)
        const nearby = range < 6
        const title = resident ? localText(resident.name + '’s house') : occupant ? homeLabel(occupant) : ''
        const size = resident
          ? T.MathUtils.clamp(innerWidth * 0.018, 18, 29)
          : T.MathUtils.clamp(innerWidth * 0.0142, 15, 23)
        const margin = size * (1.95 + title.length * 0.255)
        sign.hidden =
          range > (resident ? 26 : 18) ||
          (!occupant && !resident) ||
          !building.visible ||
          facing < r ||
          spot.z > 1 ||
          spot.z < 0 ||
          Math.abs(spot.x) > (nearby ? 1 : 1 - margin / innerWidth)
        if (!sign.hidden) {
          if (sign.lastElementChild.textContent !== title) sign.lastElementChild.textContent = title
          sign.classList.toggle('mine', i + 1 === id)
          const sx = T.MathUtils.clamp(((spot.x + 1) * innerWidth) / 2, margin, innerWidth - margin)
          const sy = ((1 - spot.y) * innerHeight) / 2
          plaques.push({ sign, sx, sy, range, margin })
        }
      })
      // When looking down a row of houses, prioritise the closest readable sign.
      plaques.sort((a, b) => a.range - b.range)
      for (const [i, plaque] of plaques.entries()) {
        const { sign, sx, sy, margin } = plaque
        sign.hidden = plaques.some(
          (other, j) =>
            j < i &&
            !other.sign.hidden &&
            Math.abs(other.sx - sx) < other.margin + margin &&
            Math.abs(other.sy - sy) < 52,
        )
        if (!sign.hidden) sign.style.transform = `translate(${sx}px, ${sy}px) translate(-50%,-50%)`
      }
      // When several pairs miss the same bell, show one pair on the seat.
      const visible = frame.players.filter((pl) => !pl.inside && (!pl.sling || pl === passenger))
      for (const key of cast.keys())
        if (typeof key === 'number' && !visible.some((pl) => pl.id === Math.abs(key))) remove(key)
      for (const player of visible) {
        drawTwin(player, dt, t, player.id === id, frame.time)
        if (player.id !== id) drawActor(player, playerActor(player, false), dt, t, false, frame.time)
      }
      for (const v of frame.villagers) {
        if (v.home) {
          if (cast.has(v.name)) remove(v.name)
          continue
        }
        drawActor(v, cast.get(v.name) || addActor(v.name, villager(v.name)), dt, t, false)
      }
      // A name behind a closer plush should never be printed across its face.
      tags.sort((a, b) => a.range - b.range)
      for (let i = 1; i < tags.length; i++) {
        const tag = tags[i]
        for (let j = 0; j < i; j++) {
          const front = tags[j]
          if (
            Math.abs(front.x - tag.x) * camera.aspect < 0.26 &&
            tag.y < front.y + 0.07 &&
            tag.y > front.y - 0.46
          ) {
            tag.label.hidden = true
            break
          }
        }
      }
      tags.length = 0
    }
    const hello = inPlayroom && frame.events.some((e) => e.id === id && e.action === 'hello')
    for (const e of frame.events) {
      effect(e)
      const twin = frame.players.find((pl) => pl.id === e.id)?.twin
      if (twin) effect({ ...e, ...twin, id: -e.id })
    }
    frame.events.length = 0
    for (let i = particles.length - 1; i >= 0; i--) {
      const particle = particles[i],
        obj = particle.obj
      particle.age += dt
      const u = particle.age / particle.ttl
      if (u >= 1) {
        obj.removeFromParent()
        particles.splice(i, 1)
        continue
      }
      if (particle.poop) {
        obj.rotation.y = yaw
        obj.position.y = (inside ? 0.11 : 0) + Math.max(0, Math.sin(u * 19) * Math.max(0, 0.7 - u * 3))
        obj.scale.setScalar(Math.min(1, (1 - u) * 7))
      } else {
        obj.position.addScaledVector(particle.velocity, dt)
        obj.rotation.z += dt * 6
        if (!particle.puff) particle.velocity.y -= dt * 3.8
        obj.scale.setScalar(Math.sin(Math.PI * u) ** 0.5)
      }
    }
    if (inside) {
      if (sleepingBags(p) || (p.visitKind === 'sleepover' && p.activity === 'sleep')) darkness = 1
      roomLight(darkness * 0.92)
      indoors.backgroundIntensity = 1 - 0.8 * darkness
      if (inPlayroom) {
        const shot = playCamera(p, camera.aspect, frame.time)
        if (partyIds && !p.activity) {
          shot.h = Math.max(shot.h, 6.35 / camera.aspect)
          shot.x = 0
        }
        if (partyIds && p.activity === 'blocks') {
          shot.h = Math.max(shot.h, 3.54 / camera.aspect)
          shot.x = -3.3
        }
        if (!roomShot) roomShot = shot
        const f = 1 - Math.exp(-dt * 8.6)
        for (const key of Object.keys(shot)) roomShot[key] += (shot[key] - roomShot[key]) * f
        playroom.animate(p, frame.time, hello, darkness)
      } else {
        const bags = sleepingBags(p)
        const family = familyGames.includes(p.activity)
        const sleeping = p.activity === 'sleep' || p.activity === 'brush' || family
        if (sleeping)
          bedsideTarget =
            bags || family
              ? { x: familyX - 0.22, z: bags ? -3.8 : 1.94 }
              : p.activity === 'brush'
                ? { x: (p.x + p.twin.x) / 2, z: p.z }
                : bedFor(p)
        const target = bedsideTarget ?? furniture[0]

        bedside += ((sleeping ? 1 : 0) - bedside) * (1 - Math.exp(-dt * 5.8))
        const wideHeight = Math.max(7.85, Math.min(9.4, 9.65 / camera.aspect))
        const h = T.MathUtils.lerp(
          wideHeight,
          bags || family
            ? Math.max(3.98, (camera.aspect > 1.16 ? 6.14 : 5.12) / camera.aspect)
            : Math.max(3.35, 2.23 / camera.aspect),
          bedside,
        )
        const reach = Math.max(0, 23.6 - h * camera.aspect)
        const follow = T.MathUtils.clamp((p.x + p.twin.x) / 2, 5 - reach, 5 + reach)
        roomShot = {
          x: T.MathUtils.lerp(
            follow,
            target.x + 0.22 - ((bags || family) && camera.aspect > 1.16 ? 0.62 : 0),
            bedside,
          ),
          y: 0.76 + 0.75 * bedside,
          z: T.MathUtils.lerp(0.5, target.z + 0.46, bedside),
          h,
          rise: family ? 9.6 : ((17.26 - 0.76 - 0.75 * bedside) * 17.8) / (17.8 - bedside * 5.25),
        }
        interior.animate(p, frame.time, darkness)
      }
      const { x: pan, y: height, z: centreZ, h, rise } = roomShot
      const w = h * camera.aspect
      Object.assign(roomCamera, { left: -w, right: w, top: h, bottom: -h })
      roomCamera.updateProjectionMatrix()
      roomCamera.position.set(pan, height + rise, centreZ + 17.8)
      roomCamera.lookAt(pan, height, centreZ)
      roomCamera.updateMatrixWorld()
      showThoughts(p, roomCamera, frame.time)
      if (!partyIds) familyNames(p)
      drawGuests(guestsHere, dt, t, frame.time)
      renderer.render(indoors, roomCamera)
      return
    }
    showThoughts(p, camera, frame.time)
    motes.position.set(x, 0, z)
    for (let i = 0; i < motes.count; i++) {
      const stink = p.stink >= smelly && i < 10
      const r = stink ? 1.12 : 4 + (i % 15)
      transform.position.set(
        Math.cos(i * 2.4 + t * 0.23) * r,
        stink
          ? 0.66 + ((i * 0.31 + t) % 1) * 1.57
          : season === 'Winter'
            ? 7 - ((i * 0.73 + t * 1.8) % 7)
            : 1 + (i % 13) * 0.45 + 0.32 * Math.sin(i + t),
        Math.sin(i * 2.4 + t * 0.23) * r,
      )
      transform.scale.setScalar(stink ? 1.9 : (0.42 + 0.28 * Math.sin(i + t * 2)) * (1 + darkness * 1.2))
      motes.setColorAt(
        i,
        new T.Color(
          stink ? 0x9efd65 : season === 'Winter' ? 0xffffff : season === 'Autumn' ? 0xff9543 : 0xfff7a3,
        ),
      )
      transform.updateMatrix()
      motes.setMatrixAt(i, transform.matrix)
    }
    motes.instanceMatrix.needsUpdate = true
    motes.instanceColor.needsUpdate = true
    photo(scene, shot ? Math.hypot(dist, shot.height - shot.aim) : dist)
  }
  function reset() {
    trip = undefined
    inClass = false
    sling(null)
    animateOutings([], 0)
    titles.stage.visible = false
    for (const sign of signs) sign.hidden = true
    for (const thought of thoughts) thought.hidden = true
    for (const key of cast.keys()) remove(key)
    guestKeys.clear()
    for (const { obj } of particles) obj.removeFromParent()
    particles.length = 0
  }
  return { render, reset, showTitles, showSchool, showLesson }
}
