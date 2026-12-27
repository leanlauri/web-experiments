import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const url = process.env.GAME_URL || 'http://127.0.0.1:5173/'
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || undefined,
  args: ['--enable-unsafe-swiftshader'],
})
const errors = []
async function open(options) {
  const page = await browser.newPage(options)
  page.on('pageerror', (error) => errors.push(String(error)))
  page.on('response', (res) => {
    if (res.status() >= 400) errors.push(res.url() + ' ' + res.status())
  })
  await page.goto(url)
  await page.waitForSelector('#hud:not([hidden])', { state: 'attached' })
  return page
}
try {
  const page = await open({ viewport: { width: 1280, height: 760 } })
  const text = (id) => page.locator('#' + id).textContent()
  assert.equal(await text('place'), 'Briar Keep')
  await page.click('#sound')
  assert.equal(await page.locator('#sound').getAttribute('aria-label'), 'Turn sound on')
  await page.keyboard.press('Escape')
  await page.waitForSelector('#overlay')
  assert.equal(await text('heading'), 'Game paused')
  await page.click('#primary')
  await page.waitForSelector('#overlay', { state: 'hidden' })

  // Freeze frame delivery, then play using DOM key events and a reproducible clock.
  // This uses the same public UI for a dev server and the built Pages site.
  await page.evaluate(
    () =>
      new Promise((resolve) => {
        const raf = window.requestAnimationFrame.bind(window),
          queue = []
        window.requestAnimationFrame = (fn) => queue.push(fn)
        raf((now) => {
          window.advance = (frames) => {
            for (let i = 0; i < frames; i++) {
              now += 50
              for (const fn of queue.splice(0)) fn(now)
            }
          }
          resolve()
        })
      }),
  )
  const advance = (n) => page.evaluate((n) => window.advance(n), n)
  const press = async (code) => {
    await page.keyboard.press(code)
    await advance(1)
  }
  const travel = async () => {
    for (const key of ['ArrowRight', 'ArrowUp', 'f']) await page.keyboard.down(key)
  }
  const release = async () => {
    for (const key of ['ArrowRight', 'ArrowUp', 'f']) await page.keyboard.up(key)
  }
  await page.keyboard.down('ArrowLeft')
  await advance(10)
  await page.keyboard.up('ArrowLeft')
  await press('e')
  assert.equal(await text('heading'), 'Craft a pop gun')
  await press('Enter')
  assert.equal(await text('attack'), 'Shoot')
  await travel()
  await advance(70)
  assert.match(await text('prompt'), /Open chest/)
  await press('e')
  assert.ok(Number(await text('count')) >= 10)
  assert.match(await text('power'), /Apple boost/)
  await advance(4)
  await press('Space')
  for (const name of ['Emberwatch', 'Crownspire', 'You’re the king!']) {
    for (let i = 0; i < 65; i++) {
      await advance(4)
      if (
        (await page.locator('#prompt:not([hidden])').count()) &&
        /Next castle|Take the crown/.test(await text('prompt'))
      )
        break
    }
    await release()
    await press('e')
    if (name === 'You’re the king!') {
      await advance(35)
      assert.equal(await text('heading'), name)
    } else {
      assert.equal(await text('place'), name)
      await travel()
    }
  }
  await press('Enter')
  await travel()
  await advance(165)
  assert.equal(await text('heading'), 'Poop!')
  await release()
  await press('Enter')
  assert.equal(await text('place'), 'Briar Keep')
  assert.equal(await text('count'), '0')
  console.log('Keyboard completed three castles, coronation, slingshot and restart')

  // Replay the first castle on a standard gamepad with no keyboard or clicked prompts.
  await page.evaluate(() => {
    const device = { connected: true, mapping: 'standard', axes: [], buttons: [] }
    Object.defineProperty(navigator, 'getGamepads', { value: () => [null, device] })
    window.playPad = (x, y, buttons, frames) => {
      device.axes = [x, y, 0, 0]
      device.buttons = Array.from({ length: 16 }, (_, i) => ({ pressed: buttons.includes(i) }))
      window.advance(frames)
    }
  })
  const pad = (x, y, buttons = [], frames = 1) =>
    page.evaluate((args) => window.playPad(...args), [x, y, buttons, frames])
  await pad(-1, 0, [], 10)
  await pad(0, 0, [12])
  assert.equal(await text('heading'), 'Craft a pop gun')
  await pad(0, 0, [0])
  assert.equal(await text('attack'), 'Shoot')
  await pad(1, -1, [2], 70)
  assert.match(await text('prompt'), /Open chest/)
  assert.equal(await text('count'), '6')
  await pad(0, -1, [2])
  assert.equal(await text('notice'), '+4 gold')
  await pad(1, -1, [2], 4)
  await pad(1, -1, [0, 2])
  for (let i = 0; i < 60; i++) {
    await pad(1, -1, [2], 4)
    if ((await page.locator('#prompt:not([hidden])').count()) && /Next castle/.test(await text('prompt')))
      break
  }
  await pad(0, 0)
  await pad(0, 0, [12])
  assert.equal(await text('place'), 'Emberwatch')
  await page.close()
  console.log('Gamepad D-pad and left stick opened the workshop, chest and castle gate')
  const phone = await open({ isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 } })
  const screen = await phone.context().newCDPSession(phone)
  const touch = (type, ...touchPoints) => screen.send('Input.dispatchTouchEvent', { type, touchPoints })
  async function center(selector, id) {
    const box = await phone.locator(selector).boundingBox()
    assert.ok(box && box.width > 40)
    return { x: box.x + box.width / 2, y: box.y + box.height / 2, id }
  }
  // Check every animation frame, as running past a chest only shows its prompt briefly.
  const prompt = (label) =>
    phone.waitForFunction((text) => {
      const button = document.getElementById('prompt')
      return !button.hidden && button.textContent.includes(text)
    }, label)
  const stick = await center('#stick', 1)
  await touch('touchStart', stick)
  await touch('touchMove', { ...stick, x: stick.x - 47 })
  await prompt('Workshop')
  await touch('touchEnd')
  await phone.waitForSelector('#stick:not(.dragging)')
  await phone.touchscreen.tap(stick.x, stick.y - 52)
  await phone.waitForSelector('#primary')
  await phone.tap('#primary')
  await phone.waitForSelector('#overlay', { state: 'hidden' })
  const shoot = await center('[data-key="attack"]', 2)
  await touch('touchStart', stick)
  const right = { ...stick, x: stick.x + 90 }
  await touch('touchMove', right)
  await touch('touchStart', right, shoot)
  await prompt('Climb')
  assert.equal(await phone.textContent('#count'), '4')
  await touch('touchMove', { ...right, y: stick.y - 90 }, shoot)
  await phone.waitForFunction(() => !document.getElementById('power').hidden)
  await touch('touchCancel')
  await phone.waitForSelector('#stick:not(.dragging)')
  assert.equal(await phone.locator('#stick span').evaluate((knob) => knob.style.transform), '')
  await phone.tap('#menu')
  await phone.waitForSelector('#primary')
  await phone.tap('#primary')
  await phone.waitForSelector('#overlay', { state: 'hidden' })
  await phone.setViewportSize({ width: 844, height: 390 })
  const landscape = await center('#stick', 1)
  await touch('touchStart', landscape)
  await touch('touchMove', { ...landscape, x: landscape.x + 45 })
  await prompt('Climb')
  await touch('touchMove', { ...landscape, y: landscape.y - 56 })
  await phone.waitForSelector('#prompt', { state: 'hidden' })
  await touch('touchMove', { ...landscape, x: landscape.x + 44, y: landscape.y - 44 })
  await prompt('Open chest')
  await touch('touchMove', { ...landscape, y: landscape.y - 55 })
  await phone.waitForFunction(() => document.getElementById('notice').textContent === '+4 gold')
  await touch('touchEnd')
  await phone.tap('[data-key="jump"]')
  await phone.tap('[data-key="attack"]')
  assert.deepEqual(errors, [])
  console.log(
    'Touch thumbstick, multitouch combat, wall and rope climbing, pause and rotation passed on ' + url,
  )
} finally {
  await browser.close()
}
