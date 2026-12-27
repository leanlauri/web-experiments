import assert from 'node:assert/strict'

// Supply only the browser's Gamepad API. All actions go through the running game's polling loop.
async function connect(page) {
  await page.bringToFront()
  function installPad() {
    window.pad = {
      index: 0,
      id: 'Xbox Wireless Controller',
      connected: true,
      mapping: 'standard',
      axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
    }
    Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [window.pad] })
  }
  await page.addInitScript(installPad)
  await page.evaluate(installPad)
  await page.waitForSelector('body.using-pad', { state: 'attached' })
}

async function press(page, ...buttons) {
  await page.evaluate(async (buttons) => {
    const frame = () => new Promise((resolve) => requestAnimationFrame(resolve))
    await frame()
    for (const button of buttons) {
      window.pad.buttons[button].pressed = true
      await frame()
      window.pad.buttons[button].pressed = false
      await frame()
    }
  }, buttons)
}

const [a, b, x, y, lb, rb, lt, rt] = [0, 1, 2, 3, 4, 5, 6, 7]
const [view, menu, trail, center, up, down, left, right] = [8, 9, 10, 11, 12, 13, 14, 15]

export async function playWithController(page) {
  await connect(page)
  await page.waitForSelector('#quick:focus')
  await press(page, view)
  await page.waitForSelector('#sound[aria-label="Turn on sounds"]')
  await press(page, view, down, down, down, a)
  await page.waitForSelector('[data-character="Main Character"]:focus')
  await press(page, right, a)
  await page.waitForSelector('[data-character=Butko][aria-pressed=true]')
  await press(page, up, up, a)
  await page.waitForSelector('#nickname:focus')
  await press(page, a, a, right, a)
  assert.equal(await page.inputValue('#nickname'), 'Ab')
  await press(page, b, down, a)
  await page.waitForSelector('[data-character=Butko]:focus')
  await press(page, left, up)
  await page.waitForSelector('#toggle:focus')
  await press(page, a, b, up, a)
  await page.waitForSelector('#titles[data-scene=opening]')
  await press(page, a)
  await page.waitForSelector('[data-action=hat][aria-pressed=true]')
  await page.waitForSelector('#world[aria-label="Playing as Butko"]')
  assert.equal(await page.textContent('[data-action=jump] kbd'), 'A')
  assert.equal(await page.textContent('[data-action=stink] kbd'), 'RT')
  await page.evaluate(() => (window.pad.axes = [0, -1, 0.3, 0.2]))
  await page.evaluate(async () => {
    for (let i = 0; i < 8; i++) await new Promise((resolve) => requestAnimationFrame(resolve))
  })
  assert.equal(await page.locator('#bar').evaluate((el) => el.style.width), '0%')
  await page.evaluate(() => window.pad.axes.fill(0))
  await press(page, center, a)
  await page.waitForSelector('[data-action=jump].cooling')
  await press(page, rt)
  await page.waitForFunction(() => document.querySelector('#bar').style.width === '100%')
  await press(page, y)
  await page.locator('#tip', { hasText: 'Plop' }).waitFor()
  assert.equal(await page.locator('#bar').evaluate((el) => el.style.width), '100%')
  assert.equal(await page.textContent('#trail kbd'), 'LS')
  await press(page, trail, a)
  await page.waitForSelector('#trailMap')
  await page.evaluate(() => (window.pad.axes[1] = -1))
  await page.locator('#place', { hasText: 'Lily Pond' }).waitFor()
  await page.evaluate(() => (window.pad.axes[1] = 0))
  await press(page, b)
  await page.waitForSelector('[data-forest=ducks]:focus')
  await press(page, a)
  await page.locator('#tip', { hasText: 'Quack!' }).waitFor()
  await press(page, trail)
  await page.waitForSelector('#trailMap', { state: 'hidden' })
  await press(page, x)
  await page.locator('#tip', { hasText: 'Toot' }).waitFor()
  await press(page, lb)
  await page.waitForSelector('[data-action=hat][aria-pressed=false]')
  await press(page, rb)
  await page.locator('#use', { hasText: 'Enter home' }).waitFor()
  await press(page, b)
  await page.locator('#doorway', { hasText: 'Go outside' }).waitFor()
  await page.evaluate(() => (window.pad.axes[0] = 1))
  await page.locator('#use', { hasText: 'Choose food' }).waitFor()
  await page.evaluate(() => (window.pad.axes[0] = 0))
  await press(page, b, a)
  await page.locator('#tip', { hasText: 'Crunch!' }).waitFor()
  assert.equal(await page.locator('#bar').evaluate((el) => el.style.width), '45%')
  await page.waitForSelector('#attend:focus')
  await press(page, up)
  await page.waitForSelector('#skipSchool:focus')
  await press(page, b)
  await press(page, lt, down, a, b)
  await page.waitForSelector('#world[aria-label="Playing as Snorlax"]')
  await page.locator('#doorway', { hasText: 'Ab · 1 · Go outside' }).waitFor()
  await press(page, rb)
  await page.locator('#use', { hasText: 'Enter home' }).waitFor()
  await press(page, b)
  await page.locator('#doorway', { hasText: 'Go outside' }).waitFor()
  await page.evaluate(() => (window.pad.axes[1] = -1))
  await page.locator('#use', { hasText: 'Playroom' }).waitFor()
  await page.evaluate(() => (window.pad.axes[1] = 0))
  await press(page, b)
  await page.locator('#use', { hasText: 'Meet Butko' }).waitFor()
  await press(page, b, up, a)
  await page.locator('#use', { hasText: 'Get up' }).waitFor()
  await press(page, b)
  await page.locator('#use', { hasText: 'Meet Butko' }).waitFor()
  await press(page, menu, down, down, a)
  await page.locator('#guide', { hasText: 'Right stick' }).waitFor()
  await press(page, b, menu, up, a)
  await page.waitForSelector('#titles.signed[data-scene=ending]')
  assert.equal(await page.textContent('#credit'), 'a game by Olivia Auronen')
  await press(page, b)
  await page.waitForSelector('#local:focus')
  await press(page, up, up, up)
  await page.waitForSelector('#continueGame:focus')
  await press(page, a)
  await page.locator('#use', { hasText: 'Meet Butko' }).waitFor()
  await page.locator('#playroom', { hasText: 'Back to house' }).waitFor()
  assert.ok(await page.isHidden('#titles'))
  await page.evaluate(() => (window.pad.connected = false))
  await page.waitForSelector('body.using-pad', { state: 'detached' })
  assert.equal(await page.textContent('[data-action=jump] kbd'), 'Space')
  console.log(
    'Controller nickname, character, movement, Stink, kitchen, playroom, quiet time and menus passed',
  )
}

export async function joinWithController(page, code) {
  await connect(page)
  await press(page, down, a, down, a)
  await page.waitForSelector('#roomKeys')
  await press(page, a, x)
  assert.equal(await page.inputValue('input'), '')
  await press(page, b)
  await page.waitForSelector('input:focus')
  await press(page, a)
  let current = 0
  for (const char of code) {
    const target = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'.indexOf(char)
    const row = Math.floor(target / 8) - Math.floor(current / 8)
    const column = (target % 8) - (current % 8)
    await press(
      page,
      ...Array(Math.abs(row)).fill(row > 0 ? down : up),
      ...Array(Math.abs(column)).fill(column > 0 ? right : left),
      a,
    )
    current = target
  }
  assert.equal(await page.inputValue('input'), code)
  await page.waitForSelector('button[type=submit]:focus')
  await press(page, a)
}

export async function fartWithController(page) {
  await press(page, x)
  await page.locator('#tip', { hasText: 'Toot' }).waitFor()
  await page.keyboard.press('h')
  await page.waitForSelector('body.using-pad', { state: 'detached' })
  await page.waitForSelector('[data-action=hat][aria-pressed=true]')
  console.log('Controller room keypad, multiplayer action and keyboard handoff passed')
}
