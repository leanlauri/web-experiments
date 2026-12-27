import '@fontsource/lilita-one/latin-400.css'
import '@fontsource/nunito/latin-800.css'
import '@fontsource/nunito/latin-900.css'
import { Game, step, clamp } from './game.js'
import { makeView } from './view.js'
import { readGamepad } from './gamepad.js'
import { thumbstick } from './thumbstick.js'
import * as sound from './sounds.js'

const el = (id) => document.getElementById(id)
const game = new Game()
const view = await makeView(el('game'), game).catch((error) => {
  el('loading').textContent = 'Couldn’t load the castle. Check WebGL and reload.'
  throw error
})
const keys = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  Space: 'jump',
  KeyF: 'attack',
  KeyX: 'attack',
  KeyE: 'use',
}
const held = new Map()
const stick = thumbstick(
  el('stick'),
  () => {
    if (game.mode !== 'play') return false
    held.delete('auto')
    return true
  },
  (tilt) => {
    upPressed = tilt
  },
)
let jump = false,
  use = false,
  upPressed = false,
  attack = false,
  endingAt = 0,
  noticeEnd = 0,
  lastMode,
  lastPrompt,
  t = 0,
  last = 0,
  elapsed = 0
function clear() {
  held.clear()
  stick.reset()
  document.querySelectorAll('.held').forEach((b) => b.classList.remove('held'))
  jump = attack = use = upPressed = false
}
function press(id, key) {
  if (game.mode !== 'play') return
  if (!key) return
  held.set(id, key)
  if (key === 'attack') attack = true
  if (key === 'jump') jump = true
  if (key === 'use') use = true
  if (key === 'up' && id !== 'auto') upPressed = true
}
function show(message) {
  el('notice').textContent = message
  noticeEnd = t + 2.35
}
const messages = {
  chest: '+4 gold',
  apples: 'Apple power! Full hearts, higher jumps',
  craft: 'Pop gun ready!',
  heal: 'Armor repaired!',
  locked: 'Look for gold in the chests',
  launch: 'Slingshot!',
  next: 'Castle cleared!',
}
game.emit = (event, obj) => {
  view.effect(event, obj)
  sound.play(event)
  if (event === 'level') {
    clear()
    noticeEnd = endingAt = 0
  }
  if (event === 'splat' || event === 'win') {
    endingAt = t + 1.55
    noticeEnd = 0
  }
  if (messages[event]) show(messages[event])
}
function pause() {
  if (game.mode === 'play') game.mode = 'pause'
  else if (['craft', 'pause', 'confirm'].includes(game.mode)) game.mode = 'play'
  clear()
}
function primary() {
  if (t < endingAt) return
  switch (game.mode) {
    case 'pause':
      game.mode = 'play'
      break
    case 'craft':
      game.craft()
      break
    case 'lost':
      game.gold = entryGold
      game.load(game.index)
      break
    case 'win':
    case 'confirm':
    case 'splat':
      game.restart()
      break
  }
  clear()
}
function secondary() {
  if (game.mode === 'pause') game.mode = 'confirm'
  else if (game.mode === 'confirm') game.mode = 'pause'
  else if (game.mode === 'craft') game.mode = 'play'
  clear()
}
el('menu').onclick = pause
el('primary').onclick = primary
el('secondary').onclick = secondary
el('sound').onclick = () => {
  sound.toggle()
  el('sound')
    .querySelector('use')
    .setAttribute('href', sound.muted ? '#muted' : '#volume')
  el('sound').ariaLabel = sound.muted ? 'Turn sound on' : 'Mute sound'
}
el('prompt').onclick = () => {
  if (game.prompt()?.action === 'climb') {
    // Tapping the prompt starts a climb. Moving the thumbstick takes over.
    press('auto', 'up')
  } else use = true
}
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey) return
  sound.unlock()
  if (e.target instanceof HTMLButtonElement && (e.code === 'Enter' || e.code === 'Space')) return
  if (!keys[e.code] && !['Enter', 'Escape', 'KeyP'].includes(e.code)) return
  e.preventDefault()
  if (e.repeat) return
  if (e.code === 'Escape' || e.code === 'KeyP') pause()
  else if (game.mode !== 'play' && (e.code === 'Enter' || e.code === 'KeyE')) primary()
  else press(e.code, keys[e.code])
})
window.addEventListener('keyup', (e) => held.delete(e.code))
window.addEventListener('pointerdown', sound.unlock)
window.addEventListener('pointerup', (e) => {
  if (e.target instanceof HTMLButtonElement) e.target.blur()
})
window.addEventListener('blur', clear)
document.addEventListener('visibilitychange', () => {
  clear()
  if (document.hidden && game.mode === 'play') pause()
  last = performance.now()
})
for (const b of document.querySelectorAll('[data-key]')) {
  b.onpointerdown = (e) => {
    e.preventDefault()
    held.delete('auto')
    b.setPointerCapture(e.pointerId)
    b.classList.add('held')
    press(e.pointerId, b.dataset.key)
  }
  b.onlostpointercapture = (e) => {
    held.delete(e.pointerId)
    b.classList.remove('held')
  }
}
let previousPad = {}
function controller() {
  const pad = readGamepad()
  const previous = previousPad
  previousPad = pad
  if (pad.pause && !previous.pause) pause()
  else if (game.mode !== 'play') {
    if (pad.confirm && !previous.confirm) primary()
    else if (pad.back && !previous.back) secondary()
  } else {
    if (pad.confirm && !previous.confirm) jump = true
    if (pad.attack && !previous.attack) attack = true
    if (pad.left || pad.right || pad.up || pad.down) held.delete('auto')
  }
  return pad
}

let entryGold = 0,
  previousLevel
function modal(mode) {
  const final = game.index === 2
  const goal =
    'Collect ' +
    game.level.goal +
    ' gold ' +
    (final ? 'and take the crown.' : 'and enter the gate on the right.')
  const controls = previousPad.connected
    ? 'Use the left stick or D-pad. Push up to climb or open chests and doors. A / ✕ jumps and X / □ attacks.'
    : el('stick').offsetWidth > 0
      ? 'Push up to climb or open chests and doors. Push down to drop through wood. You can also tap prompts.'
      : 'Move with arrows or WASD. Push up to climb or open chests and doors. Space jumps, F attacks and E interacts.'
  const dialogs = {
    pause: [
      'Castle ' + (game.index + 1) + ' of 3',
      'Game paused',
      goal + '\n\n' + controls + '\nVisit the house to craft a pop gun. Jump over the slingshot!',
      'Resume',
      'Restart game',
    ],
    confirm: [
      'Back to the beginning',
      'Start over?',
      'You’ll lose your gold and return to the first castle.',
      'Restart game',
      'Cancel',
    ],
    craft: game.gun
      ? ['Workshop', 'Repair armor', 'Restore all three hearts at the workbench.', 'Repair armor', 'Leave']
      : [
          'Workshop',
          'Craft a pop gun',
          'Use the wood and iron on the workbench to shoot the Wonkosaurus from a distance.',
          'Craft pop gun',
          'Keep my sword',
        ],
    splat: [
      'Slingshot trap',
      'Poop!',
      'You landed in a giant pile of poop. Start again to get back into the castle.',
      'Restart game',
    ],
    lost: [
      game.level.name,
      'Out of hearts',
      'Try this castle again. Jump on the Wonkosaurus or attack before it reaches you.',
      'Retry castle',
    ],
    win: [
      'All three castles conquered',
      'You’re the king!',
      'With ' + game.gold + ' gold in the royal treasury, the crown is yours.',
      'Play again',
    ],
  }
  const dialog = dialogs[mode]
  el('overlay').hidden = !dialog
  if (!dialog) return
  clear()
  ;['eyebrow', 'heading', 'description', 'primary', 'secondary'].forEach((id, i) => {
    el(id).hidden = !dialog[i]
    el(id).textContent = dialog[i] || ''
  })
}
function hud(pos) {
  if (previousLevel !== game.level) {
    entryGold = game.gold
    previousLevel = game.level
    el('number').textContent = 'CASTLE ' + (game.index + 1) + ' / 3'
    el('place').textContent = game.level.name
    el('goal').textContent = game.level.goal
  }
  if (lastMode !== game.mode && t >= endingAt) {
    modal(game.mode)
    lastMode = game.mode
  }
  const p = game.p
  const update = (id, text) => {
    if (el(id).textContent !== String(text)) el(id).textContent = text
  }
  el('hints').hidden = game.p.x > 9 || game.mode !== 'play'
  update('jumpKey', previousPad.connected ? 'A / ✕' : 'Space')
  update('attackKey', previousPad.connected ? 'X / □' : 'F')
  update('useKey', previousPad.connected ? '↑' : 'E')
  update('count', game.gold)
  el('goal').classList.toggle('met', game.gold >= game.level.goal)
  update('attack', game.gun ? 'Shoot' : 'Attack')
  el('health').ariaLabel = p.hp + ' hearts'
  Array.from(el('health').children).forEach((h, i) => h.classList.toggle('empty', i >= p.hp))
  el('power').hidden = !p.power
  if (p.power) update('power', 'Apple boost  ' + Math.ceil(p.power) + 's')
  el('notice').hidden = t >= noticeEnd
  const hint = game.prompt()
  el('prompt').hidden = !hint
  if (hint) {
    const button = el('prompt')
    if (lastPrompt !== hint.label) {
      button.innerHTML = '<kbd>' + (hint.action === 'drop' ? '↓' : '↑') + '</kbd>' + hint.label
      lastPrompt = hint.label
    }
    const margin = ((button.offsetWidth * 0.5 + 9) / innerWidth) * 100
    button.style.left = clamp(pos.x, margin, 100 - margin) + '%'
    button.style.top = clamp(pos.y, 23, 85) + '%'
  }
}
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000)
  last = now
  const pad = controller()
  if (['play', 'flight', 'win', 'splat'].includes(game.mode)) {
    t += dt
    elapsed += dt
    const input = {
      ...pad,
      ...stick.read(),
      ...Object.fromEntries(Array.from(held.values(), (k) => [k, true])),
    }
    while (elapsed >= step) {
      game.tick({ ...input, jump, use, upPressed, attack: attack || input.attack })
      if (!game.p.grip) held.delete('auto')
      jump = attack = use = upPressed = false
      elapsed -= step
    }
  }
  const pos = view.render(dt, t)
  hud(pos)
  el('loading').hidden = true
  el('hud').hidden = false
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
