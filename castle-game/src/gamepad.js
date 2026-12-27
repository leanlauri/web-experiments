import { direction } from './thumbstick.js'

// Use the same movement curve as the touchscreen, with digital D-pad priority.
export function readGamepad() {
  let pad
  try {
    pad = navigator.getGamepads?.().find((device) => device?.connected)
  } catch {
    // Embedded pages can disable the Gamepad API.
    return {}
  }
  if (!pad) return {}
  const down = (i) => !!pad.buttons[i]?.pressed
  const x = Number(down(15)) - Number(down(14))
  const y = Number(down(13)) - Number(down(12))
  return {
    connected: true,
    ...(x || y ? direction(x, y) : direction(pad.axes[0] ?? 0, pad.axes[1] ?? 0)),
    confirm: down(0),
    back: down(1),
    attack: down(2),
    pause: down(9),
  }
}
