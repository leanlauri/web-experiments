const grid = document.querySelector('ul')
const projects = [...grid.querySelectorAll('a')]
const other = document.querySelector('header a')
let column = 0

function select(link) {
  link.focus({ preventScroll: true })
  link.scrollIntoView({ block: 'nearest', inline: 'nearest' })
}

function move(direction) {
  // Read the current layout so keyboard and gamepad follow the same responsive rows.
  const columns = getComputedStyle(grid).gridTemplateColumns.split(' ').length
  const current = projects.indexOf(document.activeElement)
  if (current < 0) {
    if (document.activeElement !== other) select(projects[0])
    else if (direction === 'Down') select(projects[Math.min(column, columns - 1)])
    return
  }

  column = current % columns
  if (direction === 'Up') select(current < columns ? other : projects[current - columns])
  if (direction === 'Left' && column > 0) select(projects[current - 1])
  if (direction === 'Right' && column < columns - 1 && projects[current + 1]) select(projects[current + 1])
  if (direction === 'Down' && current - column + columns < projects.length) {
    select(projects[Math.min(current + columns, projects.length - 1)])
  }
}

document.addEventListener('keydown', event => {
  if (!event.key.startsWith('Arrow') || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
  event.preventDefault()
  move(event.key.slice(5))
})

const directions = ['Up', 'Down', 'Left', 'Right']
const pads = new Map()
function readPad(pad) {
  const previous = pads.get(pad.index)
  const pressed = index => pad.buttons[index]?.pressed
  const [x = 0, y = 0] = pad.axes
  const distance = Math.max(Math.abs(x), Math.abs(y))
  // Latch the dominant axis until the stick returns to center.
  const stick = distance < 0.32 ? null : previous?.stick ||
    (distance < 0.58 ? null : Math.abs(x) > Math.abs(y) ? (x < 0 ? 'Left' : 'Right') : (y < 0 ? 'Up' : 'Down'))
  const direction = directions.find((_, i) => pressed(12 + i)) || stick
  const open = pressed(0)
  pads.set(pad.index, { stick, direction, open })

  if (!previous || (direction && direction !== previous.direction) || (open && !previous.open)) {
    document.body.classList.add('controller')
    if (document.activeElement === document.body) select(projects[0])
    if (direction && direction !== previous?.direction) move(direction)
    // The press that wakes a controller or arrived from the other site must not launch a project.
    else if (open && previous && !previous.open) document.activeElement.click()
  }
}

let frame
function poll() {
  let devices
  try { devices = navigator.getGamepads() } catch { return }
  for (const index of pads.keys()) if (!devices[index]?.connected) pads.delete(index)
  for (const pad of devices) if (pad?.connected) readPad(pad)
  if (!pads.size) document.body.classList.remove('controller')
  else frame = requestAnimationFrame(poll)
}

if (navigator.getGamepads) {
  window.addEventListener('gamepadconnected', () => { if (!pads.size) poll() })
  window.addEventListener('pagehide', () => {
    cancelAnimationFrame(frame)
    pads.clear()
  })
  window.addEventListener('pageshow', () => { if (!pads.size) poll() })
  document.addEventListener('pointerdown', () => document.body.classList.remove('controller'))
}
