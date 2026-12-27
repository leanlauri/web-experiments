// Inputs are measured in stick radii. Snap to eight directions so a slight
// vertical wobble while running doesn't drop the knight through a bridge.
export function direction(x, y) {
  const distance = Math.hypot(x, y)
  if (distance <= 0.18) return {}
  const speed = Math.min(1, (distance - 0.18) / 0.72)
  const input = {}
  if (Math.abs(x) > Math.abs(y) * 0.42) input[x < 0 ? 'left' : 'right'] = speed
  if (Math.abs(y) > Math.abs(x) * 0.42) input[y < 0 ? 'up' : 'down'] = speed
  return input
}

export function thumbstick(base, canStart, onFlickUp) {
  const knob = base.querySelector('span')
  let pointer,
    bounds,
    input = {}

  function move(event) {
    if (event.pointerId !== pointer) return
    const radius = bounds.width * 0.31
    const x = event.clientX - bounds.left - bounds.width / 2
    const y = event.clientY - bounds.top - bounds.height / 2
    const scale = radius / Math.max(radius, Math.hypot(x, y))
    knob.style.transform = `translate(${x * scale}px, ${y * scale}px)`
    input = direction(x / radius, y / radius)
  }

  function reset() {
    if (pointer === undefined) return
    const id = pointer
    pointer = undefined
    input = {}
    base.classList.remove('dragging')
    knob.style.transform = ''
    if (base.hasPointerCapture(id)) base.releasePointerCapture(id)
  }

  base.onpointerdown = (event) => {
    if (pointer !== undefined || event.button !== 0 || !canStart()) return
    event.preventDefault()
    pointer = event.pointerId
    bounds = base.getBoundingClientRect()
    base.setPointerCapture(pointer)
    base.classList.add('dragging')
    move(event)
  }
  base.onpointermove = move
  base.onpointerup =
    base.onpointercancel =
    base.onlostpointercapture =
      (event) => {
        if (event.pointerId !== pointer) return
        // Preserve a quick upward tap or flick that ends between animation frames.
        if (event.type === 'pointerup' && input.up && !input.left && !input.right) onFlickUp(input.up)
        reset()
      }
  window.addEventListener('resize', reset)
  return { reset, read: () => input }
}
