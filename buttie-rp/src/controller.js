import { t } from './language.js'
import { roomAlphabet } from './village.js'
import { createGamepad, idle } from './gamepad.js'

const $ = (selector) => document.querySelector(selector)
const dialog = $('dialog')
const pad = createGamepad()
const shortcuts = [...document.querySelectorAll('#actions kbd, #use kbd, #trail kbd')].map((key) => ({
  key,
  action: key.parentElement.dataset.action || key.parentElement.id,
  original: key.textContent,
}))

let labels,
  homeFocus,
  lastTime = 0
export let controls = idle

function updateShortcuts() {
  for (const { key, action, original } of shortcuts) key.textContent = labels?.[action] ?? t(original)
}
window.addEventListener('buttie-language', updateShortcuts)

function device(next) {
  if (labels === next) return
  labels = next
  document.body.classList.toggle('using-pad', !!labels)
  updateShortcuts()
  for (const key of document.querySelectorAll('[data-pad]')) key.textContent = labels?.[key.dataset.pad] ?? ''
  const input = $('#content input')
  if (input) input.inputMode = labels ? 'none' : 'text'
  if ($('#erase')) $('#erase').textContent = labels ? labels.fart + ' · ' + t('Delete') : t('Delete')
  if (labels && !document.activeElement.matches('#content button, #content input')) focusMenu()
}

function focus(element) {
  if (element?.tagName === 'INPUT') element.inputMode = 'none'
  element?.focus({ preventScroll: true })
  if (dialog.open) element?.scrollIntoView({ block: 'nearest' })
}
export function focusMenu() {
  if (!labels) return
  if (dialog.open) {
    focus(
      $('#languages [aria-pressed=true]') ??
        $('#nickname') ??
        $('#characters [aria-pressed=true]') ??
        $('#content button') ??
        $('#close'),
    )
    dialog.scrollTop = 0
  } else if (!$('#home').hidden)
    focus(homeFocus && !homeFocus.disabled ? homeFocus : $('.modes button:enabled'))
}

function hideKeys() {
  $('#roomKeys')?.remove()
  focus($('#content input'))
}

function openKeys(input) {
  if ($('#roomKeys')) return focus($('#roomKeys button'))
  const grid = document.createElement('div')
  grid.id = 'roomKeys'
  const join = $('#content button[type=submit]')
  const isName = input.id === 'nickname'
  const alphabet = isName ? "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-’' " : roomAlphabet
  for (const char of alphabet) {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'cream'
    button.textContent = char === ' ' ? '␣' : char
    button.onclick = () => {
      if (input.value.length < input.maxLength)
        input.value += isName && input.value && !input.value.endsWith(' ') ? char.toLowerCase() : char
      if (input.value.length === input.maxLength) focus(join)
    }
    grid.append(button)
  }
  const erase = document.createElement('button')
  erase.type = 'button'
  erase.id = 'erase'
  erase.className = 'pink'
  erase.textContent = labels.fart + ' · ' + t('Delete')
  erase.onclick = () => {
    input.value = input.value.slice(0, -1)
    if (document.activeElement === join) focus(grid.firstElementChild)
  }
  grid.append(erase)
  input.after(grid)
  focus(grid.firstElementChild)
}

function navigate(move) {
  const current = document.activeElement
  const list = dialog.open
    ? [...document.querySelectorAll('#content button, #content input')].filter(
        (el) => !el.hidden && !el.disabled,
      )
    : [
        ...document.querySelectorAll('.modes button:enabled'),
        $('#closet'),
        $('#sound'),
        $('#help'),
        $('#language'),
      ]
  if (!list.length) return
  const idx = list.indexOf(current)
  const step = move === 'up' || move === 'left' ? -1 : 1
  let next = list[(idx + step + list.length) % list.length]
  if ($('#characters') && (move === 'up' || move === 'down')) {
    next = list[(idx + step * 2 + list.length) % list.length]
  }
  if ($('#roomKeys')?.contains(current) && current.id !== 'erase' && ['up', 'down'].includes(move)) {
    const pos = idx - list.indexOf($('#roomKeys button'))
    if (move === 'up' && pos < 8) next = $('#content input')
    else if (move === 'down' && pos >= $('#roomKeys').childElementCount - 9) next = $('#erase')
    else next = list[idx + step * 8]
  }
  if (!dialog.open) homeFocus = next
  focus(next)
}

function menuInput({ move, pressed, lookY }, dt) {
  if (dialog.open && lookY) dialog.scrollTop += lookY * dt * 510
  if (pressed.use || pressed.menu) {
    if ($('#roomKeys')) hideKeys()
    else if (dialog.open) $('#close').click()
    return
  }
  if (pressed.fart && $('#erase')) $('#erase').click()
  else if (pressed.jump) {
    const target = document.activeElement
    if (target.matches('#content input')) openKeys(target)
    else if (target.matches('#content form button[type=submit]') && !$('form').checkValidity())
      openKeys($('#content input'))
    else if (target.matches('button')) target.click()
  } else if (move) navigate(move)
}

export function readController(now, playing) {
  const dt = Math.max(0, Math.min(0.1, (now - lastTime) / 1000))
  lastTime = now
  const input = pad.read(now, document.hasFocus() && !document.hidden)
  if (!input.labels) device(null)
  else if (input.changed || input.active) device(input.labels)
  controls = idle
  if (!labels) return
  if (input.pressed.sound) $('#sound').click()
  if (dialog.open || !playing) {
    if ($('#outfit')) controls = { ...idle, lookX: input.lookX }
    menuInput(input, dt)
    return
  }
  controls = input
}

export function controllerHelp() {
  if (!labels) return ''
  return `
    <kbd>Left stick</kbd><span>Move or use the D-pad</span>
    <kbd>Right stick</kbd><span>Look around · click to centre</span>
    <kbd>${labels.jump} / ${labels.use}</kbd><span>Jump or interact</span>
    <kbd>${labels.stink}</kbd><span>Get stinky</span>
    <kbd>${labels.characters}</kbd><span>Change character</span>
    <kbd>${labels.fart} / ${labels.poop}</kbd><span>Fart or poop</span>
    <kbd>${labels.hat} / ${labels.home}</kbd><span>Toggle hat or go to your door</span>
    <kbd>${labels.trail}</kbd><span>Click the left stick for forest walks</span>
    <kbd>${labels.menu} / ${labels.sound}</kbd><span>Menu or toggle sound</span>`
}
export function usingController() {
  return !!labels
}

window.addEventListener('keydown', () => device(null), true)
window.addEventListener('pointerdown', () => device(null), true)
window.addEventListener('blur', () => {
  controls = idle
  pad.reset()
})
