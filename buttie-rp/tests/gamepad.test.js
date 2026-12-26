import test from 'node:test'
import assert from 'node:assert/strict'
import { createGamepad, idle, legends } from '../src/gamepad.js'
import { readInput } from '../src/village.js'

function gamepad(index = 0, id = 'Xbox') {
  return {
    id,
    index,
    mapping: 'standard',
    connected: true,
    axes: [0, 0, 0, 0],
    buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
  }
}

test('drift is ignored and analogue speed and turning survive simulation input', () => {
  const pad = gamepad()
  const controller = createGamepad(() => [null, pad])
  pad.axes = [0.13, 0.14, -0.12, -0.1]
  assert.equal(controller.read(0).active, false)
  pad.axes = [0.6, 0, -0.4, 0]
  const { x, z, lookX } = controller.read(20)
  const input = readInput({ dx: x, dz: z, turn: -lookX })
  assert.ok(Math.abs(input.dx - 0.5) < 1e-6)
  assert.equal(input.dz, 0)
  assert.equal(input.turn, 0.25)
  assert.equal(readInput({ ...input, turn: 12 }).turn, 1)
  pad.axes = [1, 1, -1, 1]
  const next = controller.read(40)
  assert.ok(Math.abs(Math.hypot(next.x, next.z) - 1) < 1e-6)
  assert.ok(Math.abs(Math.hypot(next.lookX, next.lookY) - 1) < 1e-6)
})

test('D-pad overrides the stick and menus repeat after a delay', () => {
  const pad = gamepad()
  const { read } = createGamepad(() => [pad])
  read(0)
  pad.axes[0] = -1
  pad.buttons[13].pressed = true
  const down = read(20)
  assert.equal(down.move, 'down')
  assert.equal(down.x, 0)
  assert.equal(down.z, 1)
  assert.equal(read(380).move, null)
  assert.equal(read(395).move, 'down')
  assert.equal(read(470).move, null)
  assert.equal(read(540).move, 'down')
  pad.buttons[13].pressed = false
  assert.equal(read(550).move, 'left')
})

test('actions fire once per press and stay quiet across focus loss and reconnection', () => {
  const pad = gamepad()
  const { read } = createGamepad(() => [pad])
  pad.buttons[0].pressed = true
  assert.deepEqual(read(0).pressed, {})
  pad.buttons[0].pressed = false
  read(16)
  pad.buttons[0].pressed = true
  assert.deepEqual(read(32).pressed, { jump: true })
  assert.deepEqual(read(48).pressed, {})
  assert.equal(read(64, false), idle)
  assert.deepEqual(read(80).pressed, {})
  pad.connected = false
  assert.equal(read(96), idle)
  pad.connected = true
  assert.deepEqual(read(112).pressed, {})
  pad.buttons[0].pressed = false
  read(128)
  pad.buttons[0].pressed = true
  assert.deepEqual(read(144).pressed, { jump: true })
})

test('unavailable or unmapped controllers do not interfere with other inputs', () => {
  for (const readPads of [
    () => [],
    () => [null, { mapping: '' }],
    () => {
      throw new Error('Access denied')
    },
  ]) {
    assert.equal(createGamepad(readPads).read(0), idle)
  }
})

test('another pad can take over, with matching button prompts', () => {
  const first = gamepad(),
    second = gamepad(1, 'DualSense Wireless Controller')
  const { read } = createGamepad(() => [first, second])
  assert.equal(read(0).labels.jump, 'A')
  second.buttons[2].value = 1
  const state = read(20)
  assert.deepEqual(state.pressed, { fart: true })
  assert.equal(state.labels.fart, '□')
  assert.equal(legends('Nintendo Switch Pro Controller').use, 'A')
})
