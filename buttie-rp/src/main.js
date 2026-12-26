import './style.css'
import { controls, readController, controllerHelp, usingController, focusMenu } from './controller.js'
import { doors, interaction } from './house.js'
import { addIcons, icon } from './icons.js'
import { play, muted, toggleMute } from './sound.js'
import { Game, characters, smelly, step } from './village.js'

const $ = (selector) => document.querySelector(selector)
const dialog = $('dialog'),
  content = $('#content'),
  world = $('#world'),
  hud = $('#hud')
const actions = [...document.querySelectorAll('[data-action]')]
const keys = new Set()
const savedCharacter = localStorage.getItem('buttie-character')
const outfit = {
  character: characters.includes(savedCharacter) ? savedCharacter : characters[0],
  hat: localStorage.getItem('buttie-hat') === 'yes',
}
let session, view, tipTimer
let yaw = 0,
  pitch = 0,
  drag,
  stickX = 0,
  stickY = 0
addIcons(document)
for (let i = 0; i < 28; i++) {
  const size = 2 + Math.random() * 4
  const dot = document.createElement('i')
  dot.style.cssText =
    'left:' +
    Math.random() * 100 +
    '%;top:' +
    Math.random() * 100 +
    '%;width:' +
    size +
    'px;height:' +
    size +
    'px;animation-delay:-' +
    Math.random() * 10 +
    's;animation-duration:' +
    (5 + Math.random() * 5) +
    's'
  $('#pollen').append(dot)
}

function audioButton() {
  $('#sound').innerHTML = icon(muted ? 'mute' : 'sound')
  $('#sound').setAttribute('aria-label', muted ? 'Turn on sounds' : 'Mute sounds')
}
audioButton()
$('#sound').onclick = () => {
  toggleMute()
  audioButton()
}
document.addEventListener(
  'click',
  (e) => {
    const button = e.target.closest('button')
    if (button && !button.dataset.action && button.id !== 'sound') play('tap')
  },
  true,
)

function clearInput() {
  keys.clear()
  if (session?.ready) {
    session.dx = session.dz = session.turn = 0
    send()
  }
  drag = null
  stickX = stickY = 0
  $('#stick div').style.transform = ''
}
window.addEventListener('blur', clearInput)

function modal(title, html) {
  clearInput()
  $('#heading').textContent = title
  content.innerHTML = html
  addIcons(content)
  if (!dialog.open) dialog.showModal()
  focusMenu()
}
function close() {
  dialog.close()
  content.replaceChildren()
  if (session && !session.ready) leave()
  else focusMenu()
}
$('#close').onclick = close
dialog.oncancel = (e) => {
  e.preventDefault()
  close()
}

function help() {
  modal(
    'How to play',
    `
    <p>Press Stink to make nearby friends run away! Running and eating tacos won’t make you stinky.</p>
    <p>Fart to let off some stink or poop to clear it all. Watch for hearts when friends come back.</p>
    <p>Follow your Buddy number to your cottage, or tap My door. Take a bath or use the toilet to freshen up.</p>
    <div id="guide">${
      controllerHelp() ||
      `
      <kbd>R</kbd><span>Enter, use furniture or go out</span>
      <kbd>W A S D</kbd><span>Move or use the arrows</span>
      <kbd>Q / E</kbd><span>Turn in place or drag to look</span>
      <kbd>Space</kbd><span>Jump</span>
      <kbd>G</kbd><span>Get stinky</span>
      <kbd>C</kbd><span>Change character</span>
      <kbd>F / P</kbd><span>Fart or poop</span>
      <kbd>H</kbd><span>Toggle Bat’s Gut</span>`
    }
    </div>
    <p>${usingController() ? 'Use the right stick to scroll. Press the right face button to go back.' : 'On touchscreens, use the stick and tap the action buttons. Press a button on a connected controller to switch.'}</p>
    <button class="gold">Got it!</button>`,
  )
  $('#content button').onclick = close
}
$('#help').onclick = help
$('#closet').onclick = chooseCharacter
async function chooseCharacter() {
  modal(
    'Characters',
    `
    <canvas id="outfit" aria-label="Drag to turn your character"></canvas>
    <div id="characters" role="group" aria-label="Choose a character">
      ${characters.map((name) => `<button data-character="${name}" class="${name === outfit.character ? 'gold' : 'cream'}" aria-pressed="${name === outfit.character}">${name}</button>`).join('')}
    </div>
    <div id="outfitActions">
      <button class="pink" id="toggle" data-icon="bat" aria-pressed="${outfit.hat}" title="Toggle the Bat’s Gut hat">Bat’s Gut</button>
      <button class="blue" id="done">Done</button>
    </div>`,
  )
  const canvas = $('#outfit')
  for (const button of document.querySelectorAll('#characters button')) {
    button.onclick = () => {
      outfit.character = button.dataset.character
      localStorage.setItem('buttie-character', outfit.character)
      for (const choice of button.parentElement.children) {
        choice.className = choice === button ? 'gold' : 'cream'
        choice.setAttribute('aria-pressed', String(choice === button))
      }
      send(undefined, outfit)
    }
  }
  $('#toggle').onclick = () => {
    saveHat(!outfit.hat)
    $('#toggle').setAttribute('aria-pressed', String(outfit.hat))
    send(undefined, outfit)
    play('hat')
  }
  $('#done').onclick = close
  try {
    const { fittingRoom } = await import('./view.js')
    await fittingRoom(canvas, outfit, () => controls.lookX)
  } catch (error) {
    if (canvas.isConnected) showError('The 3D preview needs WebGL 2. Try enabling graphics acceleration.')
    console.error(error)
  }
}
function saveHat(on) {
  outfit.hat = on
  localStorage.setItem('buttie-hat', on ? 'yes' : 'no')
}
function privateMatch() {
  modal(
    'Private Match',
    `
    <button id="create" class="gold" data-icon="lock">Create room</button>
    <div class="divider">or join a friend</div>
    <form>
      <input placeholder="Room code" maxlength="6" autocomplete="off" minlength="6" required
        pattern="[A-HJ-NP-Za-hj-np-z2-9]{6}" title="Enter the six characters from your friend’s room" aria-label="Room code">
      <button type="submit" class="blue" data-icon="play">Join room</button>
    </form>`,
  )
  $('#create').onclick = () => start('create')
  $('form').onsubmit = (e) => {
    e.preventDefault()
    start('join/' + $('input').value.toUpperCase())
  }
}
$('#private').onclick = privateMatch
$('#quick').onclick = () => start('quick')
$('#local').onclick = () => start('local')

function showError(message) {
  leave()
  modal('Oops!', '<p></p><button class="blue">Back to menu</button>')
  $('#content p').textContent = message
  $('#content button').onclick = close
}
function tip(text, ms = 2800) {
  clearTimeout(tipTimer)
  $('#tip').textContent = text
  $('#tip').style.opacity = 1
  tipTimer = setTimeout(() => ($('#tip').style.opacity = 0), ms)
}
function menu() {
  modal(
    'Game menu',
    `
    <p>${session.local ? 'Local Practise' : session.code ? 'Room ' + session.code : 'Quick Play'}</p>
    <button class="gold" id="resume" data-icon="play">Resume</button>
    <button class="cream" id="changeCharacter" data-icon="plush">Change character</button>
    <button class="blue" id="guideBtn">How to play</button>
    <button class="pink" id="exit">Leave village</button>`,
  )
  $('#resume').onclick = close
  $('#changeCharacter').onclick = chooseCharacter
  $('#guideBtn').onclick = help
  $('#exit').onclick = leave
}
$('#menu').onclick = menu
$('#code').onclick = async () => {
  try {
    await navigator.clipboard.writeText(session.code)
    tip('Room code copied!')
  } catch {
    tip('Room code ' + session.code)
  }
}
function leave() {
  const current = session
  session = null
  if (current) {
    clearTimeout(current.timeout)
    clearInterval(current.ping)
    current.socket?.close()
  }
  clearInput()
  view?.reset()
  hud.hidden = world.hidden = $('#menu').hidden = true
  $('#home').hidden = false
  dialog.close()
  content.replaceChildren()
  focusMenu()
}
function online(s, mode) {
  const url = new URL('/buttie-rp/api/' + mode, import.meta.env.VITE_MULTIPLAYER_ORIGIN || location.href)
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
  const socket = (s.socket = new WebSocket(url))
  const lost = () => {
    if (s !== session) return
    showError(
      s.ready
        ? 'You lost the village connection. Please join again.'
        : mode.startsWith('join/')
          ? 'That room is closed or full. Check your code and try again.'
          : 'Couldn’t reach the multiplayer village. Try again or choose Local Practise.',
    )
  }
  s.timeout = setTimeout(lost, 9500)
  socket.onclose = socket.onerror = lost
  socket.onmessage = (event) => {
    if (s !== session) return
    const data = JSON.parse(event.data)
    if (data.id) {
      s.id = data.id
      s.code = data.code
      send(undefined, outfit)
      s.ping = setInterval(() => send(), 50)
    } else {
      data.events.unshift(...(s.frame?.events.slice(-24) || []))
      s.frame = data
      if (!s.ready) enter(s)
    }
  }
}

let loading
async function start(mode) {
  const s = (session = { local: mode === 'local', ready: false, dx: 0, dz: 0, accumulator: 0 })
  modal('Off we go!', '<p>Finding the forest clearing…</p>')
  try {
    loading ??= import('./view.js').then((module) => module.buildView(world))
    view = await loading
    if (s !== session) return
    if (s.local) {
      s.game = new Game()
      const p = s.game.addPlayer()
      s.id = p.id
      send(undefined, outfit)
      s.frame = s.game.frame()
      enter(s)
    } else online(s, mode)
  } catch (error) {
    loading = null
    if (s === session)
      showError('Couldn’t load the village. Please check that WebGL 2 is enabled and reload.')
    console.error(error)
  }
}
function enter(s) {
  s.ready = true
  clearTimeout(s.timeout)
  close()
  yaw = pitch = 0
  $('#home').hidden = true
  hud.hidden = world.hidden = $('#menu').hidden = false
  $('#code').hidden = !s.code
  $('#code').textContent = 'Room ' + s.code + ' · Copy'
  play('start')
  tip(
    usingController()
      ? 'Left stick to run · Right stick to look'
      : matchMedia('(pointer:coarse)').matches
        ? 'Drag to turn · Use the stick to run'
        : 'WASD to run · Drag or Q/E to turn',
    4200,
  )
  s.last = performance.now()
}

function send(action, appearance) {
  const s = session
  if (!s) return
  const input = { dx: s.dx, dz: s.dz, turn: s.turn, action, ...appearance }
  if (s.local) s.game.input(s.id, input)
  else if (s.socket?.readyState === WebSocket.OPEN) s.socket.send(JSON.stringify(input))
}
function act(action) {
  if (!session?.ready || dialog.open) return
  send(action)
}
for (const button of actions) {
  button.onclick = () => {
    act(button.dataset.action)
    button.blur()
  }
}
$('#doorway').onclick = () => act(session?.atDoor ? 'use' : 'home')
$('#use').onclick = () => act('use')
const bindings = { KeyG: 'stink', KeyR: 'use', KeyF: 'fart', KeyP: 'poop', KeyH: 'hat', Space: 'jump' }
window.addEventListener('keydown', (e) => {
  if (dialog.open || !session?.ready || e.metaKey || e.ctrlKey || e.altKey) return
  if (e.code === 'Escape' || e.code === 'KeyC') {
    e.preventDefault()
    if (e.code === 'KeyC') chooseCharacter()
    else menu()
    return
  }
  keys.add(e.code)
  if (bindings[e.code]) {
    e.preventDefault()
    if (!e.repeat) act(bindings[e.code])
  }
})
window.addEventListener('keyup', (e) => keys.delete(e.code))

const stick = $('#stick')
stick.onpointerdown = (e) => {
  stick.setPointerCapture(e.pointerId)
  stick.onpointermove(e)
}
stick.onpointermove = (e) => {
  if (!stick.hasPointerCapture(e.pointerId)) return
  const r = stick.getBoundingClientRect()
  const x = e.clientX - r.left - r.width / 2,
    z = e.clientY - r.top - r.height / 2
  const len = Math.max(32, Math.hypot(x, z))
  stickX = x / len
  stickY = z / len
  $('#stick div').style.transform = 'translate(' + stickX * 32 + 'px,' + stickY * 32 + 'px)'
}
stick.onlostpointercapture = () => {
  stickX = stickY = 0
  $('#stick div').style.transform = ''
}
world.onpointerdown = (e) => {
  drag = e
  world.setPointerCapture(e.pointerId)
}
world.onpointermove = (e) => {
  if (drag?.pointerId !== e.pointerId || session?.inside) return
  yaw -= (e.clientX - drag.clientX) * 0.008
  pitch = Math.max(-0.91, Math.min(3.2, pitch + (e.clientY - drag.clientY) * 0.012))
  drag = e
}
world.onlostpointercapture = () => {
  drag = null
}
const key = (...codes) => Number(codes.some((code) => keys.has(code)))

function update(now) {
  requestAnimationFrame(update)
  readController(now, session?.ready)
  if (session?.ready) loop(session, now)
}
requestAnimationFrame(update)

function loop(s, now) {
  const dt = Math.max(0, Math.min(0.1, (now - s.last) / 1000))
  s.last = now
  const { pressed, lookX, lookY } = controls
  if (pressed.menu || pressed.characters) {
    if (pressed.characters) chooseCharacter()
    else menu()
    return
  }
  s.turn = Math.min(1, Math.max(-1, key('KeyQ') - key('KeyE') - lookX))
  if (!s.inside) {
    yaw += s.turn * dt * 2.35
    pitch = Math.max(-0.91, Math.min(3.2, pitch + lookY * dt * 3.1))
    if (pressed.center) {
      const player = s.frame.players.find((p) => p.id === s.id)
      if (player) yaw = player.angle + Math.PI
      pitch = 0
    }
  }
  const x = key('KeyD', 'ArrowRight') - key('KeyA', 'ArrowLeft') + stickX + controls.x
  const z = key('KeyS', 'ArrowDown') - key('KeyW', 'ArrowUp') + stickY + controls.z
  s.dx = x * Math.cos(yaw) + z * Math.sin(yaw)
  s.dz = -x * Math.sin(yaw) + z * Math.cos(yaw)
  if (pressed.home) $('#doorway').click()
  else if (pressed.use && !$('#use').hidden) act('use')
  else {
    for (const button of actions) {
      if (pressed[button.dataset.action]) act(button.dataset.action)
    }
  }
  if (s.local && !dialog.open) {
    send()
    s.accumulator += dt
    while (s.accumulator >= step) {
      s.game.tick()
      s.accumulator -= step
    }
    s.frame = s.game.frame()
  }
  const frame = s.frame,
    p = frame.players.find((v) => v.id === s.id)
  if (!p) {
    leave()
    return
  }
  if (p.inside !== s.inside) {
    s.inside = p.inside
    if (p.inside) yaw = pitch = 0
    clearInput()
  }
  const action = interaction(p)
  s.atDoor = action?.action === 'enter'
  $('#doorway span').textContent =
    'Buddy ' + p.id + (p.inside ? ' · Go outside' : s.atDoor ? ' · Enter home' : ' · My door')
  $('#use').hidden = !action || !!p.activity
  $('#use span').textContent = action?.label || ''
  const stinky = p.stink >= smelly
  if (stinky && !s.stinky) tip('Phew! Fart or poop to freshen up!')
  s.stinky = stinky
  frame.events = frame.events.filter((event) => event.id === s.id || (!p.inside && !event.inside))
  for (const event of frame.events) {
    play(event.action)
    if (event.id !== s.id) continue
    if (event.action === 'door' || event.action === 'exit') {
      yaw = doors[p.id - 1].angle
      pitch = 0
      clearInput()
      tip(event.action === 'door' ? 'Your front door' : 'Back in the village!', 1600)
    }
    const message = {
      enter: 'Welcome home, Buddy ' + p.id + '!',
      sleep: 'Zzz…',
      sit: 'So cosy!',
      taco: 'Crunch! Taco time!',
      wash: 'Squeaky clean!',
      flush: 'Whoosh! All fresh ♥',
    }[event.action]
    if (message) tip(message, 1950)
    if (event.action === 'hat') {
      saveHat(p.hat)
      tip(p.hat ? 'Bat’s Gut!' : 'Hat off!', 1400)
    }
    if (event.action === 'fart') tip('Toot toot! ♥', 1400)
    if (event.action === 'poop') tip('Plop! All fresh ♥', 1600)
  }
  $('#bar').style.width = p.stink + '%'
  $('#bar').style.background = stinky ? '#a1cf36' : '#55dace'
  $('#stinkTitle').textContent = stinky ? 'Stinky!' : 'Stink'
  $('#pals').textContent =
    '♥ ' + frame.villagers.filter((v) => !v.scared).length + ' / ' + frame.villagers.length
  $('#mode').textContent = s.local
    ? 'Local Practise'
    : (s.code ? 'Private Match' : 'Quick Play') + ' · ' + frame.players.length + ' online'
  for (const button of actions) {
    const action = button.dataset.action
    button.classList.toggle('cooling', p.until[action] > frame.time)
    if (action === 'hat') button.setAttribute('aria-pressed', String(p.hat))
  }
  view.render(frame, s.id, yaw, pitch, dt, now / 1000)
}
