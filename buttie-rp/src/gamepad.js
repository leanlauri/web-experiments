// Browser standard mapping uses physical positions, independent of the button legends.
const buttons = Object.entries({
  jump: 0,
  use: 1,
  fart: 2,
  poop: 3,
  hat: 4,
  home: 5,
  characters: 6,
  stink: 7,
  sound: 8,
  menu: 9,
  trail: 10,
  center: 11,
})
const xbox = {
  jump: 'A',
  use: 'B',
  fart: 'X',
  poop: 'Y',
  hat: 'LB',
  home: 'RB',
  trail: 'LS',
  characters: 'LT',
  stink: 'RT',
  menu: 'Menu',
  sound: 'View',
}
const playstation = {
  jump: '×',
  use: '○',
  fart: '□',
  poop: '△',
  hat: 'L1',
  home: 'R1',
  trail: 'L3',
  characters: 'L2',
  stink: 'R2',
  menu: 'Options',
  sound: 'Share',
}
const nintendo = {
  jump: 'B',
  use: 'A',
  fart: 'Y',
  poop: 'X',
  hat: 'L',
  home: 'R',
  trail: 'LS',
  characters: 'ZL',
  stink: 'ZR',
  menu: '+',
  sound: '−',
}
export function legends(id = '') {
  if (/dualsense|dualshock|playstation|054c|wireless controller.*sony/i.test(id)) return playstation
  if (/nintendo|joy-con|057e/i.test(id)) return nintendo
  return xbox
}

const down = (pad, i) => pad.buttons[i]?.pressed || pad.buttons[i]?.value >= 0.5
const deadZone = 0.2

function stick(x = 0, y = 0) {
  const size = Math.hypot(x, y)
  if (!Number.isFinite(size) || size <= deadZone) return [0, 0]
  const scale = (Math.min(1, size) - deadZone) / (1 - deadZone) / size
  return [x * scale, y * scale]
}

function sample(pad) {
  const dx = Number(down(pad, 15)) - Number(down(pad, 14))
  const dy = Number(down(pad, 13)) - Number(down(pad, 12))
  const [x, z] = dx || dy ? stick(dx, dy) : stick(pad.axes[0], pad.axes[1])
  const [lookX, lookY] = stick(pad.axes[2], pad.axes[3])
  let held = 0
  for (const [, index] of buttons) if (down(pad, index)) held |= 1 << index
  return {
    index: pad.index,
    id: pad.id,
    x,
    z,
    lookX,
    lookY,
    held,
    active: Boolean(x || z || lookX || lookY || held),
  }
}

export const idle = { x: 0, z: 0, lookX: 0, lookY: 0, pressed: {}, move: null, active: false }

// Poll even when the menus are open. Only a new press can trigger an action,
// so confirming Resume or dismissing a dialog cannot also jump or use a prop.
export function createGamepad(readPads = () => navigator.getGamepads?.() ?? []) {
  let index = null,
    id = '',
    held = 0,
    direction = null,
    repeatAt = 0,
    waitForRelease = false
  function reset() {
    index = null
    direction = null
    held = 0
    waitForRelease = true
  }
  function read(now, focused = true) {
    if (!focused) {
      reset()
      return idle
    }
    let pads
    try {
      pads = Array.from(readPads())
        .filter((p) => p?.mapping === 'standard' && p.connected !== false)
        .map(sample)
    } catch {
      pads = []
    } // The embedding page can disable access to gamepads.
    if (!pads.length) {
      reset()
      return idle
    }
    const current = pads.find((p) => p.index === index && p.id === id)
    const state = current?.active ? current : (pads.find((p) => p.active) ?? current ?? pads[0])
    const changed = state !== current
    if (changed) {
      // A button held while connecting or switching tabs only wakes the controller.
      waitForRelease = !current && state.active
      held = 0
      direction = null
      index = state.index
      id = state.id
    }
    const labels = legends(id)
    if (waitForRelease && state.active) return { ...idle, labels, changed }
    waitForRelease = false
    const pressed = {}
    for (const [action, button] of buttons) {
      if (state.held & ~held & (1 << button)) pressed[action] = true
    }
    held = state.held
    const { x, z } = state
    let next = null
    if (Math.max(Math.abs(x), Math.abs(z)) > 0.52) {
      next = Math.abs(x) > Math.abs(z) ? (x > 0 ? 'right' : 'left') : z > 0 ? 'down' : 'up'
    }
    let move = null
    if (next && (next !== direction || now >= repeatAt)) {
      move = next
      repeatAt = now + (next === direction ? 145 : 375)
    }
    direction = next
    return { ...state, pressed, move, labels, changed }
  }
  return { read, reset }
}
