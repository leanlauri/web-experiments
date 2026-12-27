import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { saveKey } from '../src/save.js'
import { isolateAnalytics } from './isolateAnalytics.mjs'

const url = process.env.GAME_URL || 'http://127.0.0.1:5173/'
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL,
  args: ['--enable-unsafe-swiftshader'],
})
const errors = []
async function open(mobile = false) {
  const context = await browser.newContext({
    viewport: mobile ? { width: 390, height: 844 } : { width: 960, height: 620 },
    isMobile: mobile,
    hasTouch: mobile,
  })
  context.on('weberror', (e) => errors.push(e.error().message))
  context.setDefaultTimeout(12000)
  await context.addInitScript(() => Object.defineProperty(navigator, 'getGamepads', { value: () => [] }))
  const page = await context.newPage()
  await isolateAnalytics(page)
  await page.goto(url)
  await page.waitForSelector('#local')
  return page
}
async function leave(page) {
  await page.click('#menu')
  await page.click('#exit')
  await page.click('#skip')
  await page.waitForSelector('#continueGame:enabled')
}
async function resume(page) {
  await page.click('#continueGame')
  await page.waitForSelector('#hud')
  assert.ok(await page.isHidden('#titles'))
}
const status = (page, text) => page.locator('#mode', { hasText: text }).waitFor({ state: 'attached' })
const use = (page, text) => page.locator('#use', { hasText: text })
async function playroom(page) {
  await page.click('#doorway')
  await use(page, 'Enter home').click()
  await page.click('#playroom')
  await page.click('#toys')
  await page.click('[data-play=blocks]')
  await use(page, 'Stack block 1').click()
  await use(page, 'Stack block 2').waitFor()
}
try {
  const a = await open(true)
  assert.ok(await a.isDisabled('#continueGame'))
  assert.deepEqual(await a.locator('.modes button').allTextContents(), [
    'Continue',
    'Quick Play',
    'Private Server',
    'Local Practise',
  ])
  await a.tap('#local')
  await a.tap('#skip')
  await a.tap('[data-action=stink]')
  await playroom(a)
  await leave(a)
  await a.reload()
  await resume(a)
  await use(a, 'Stack block 2').waitFor()
  assert.equal(await a.locator('#bar').evaluate((el) => el.style.width), '100%')
  await use(a, 'Stack block 2').click()
  await use(a, 'Stack block 3').waitFor()
  await a.reload()
  await resume(a)
  await use(a, 'Stack block 3').waitFor()
  await leave(a)
  await a.tap('#local')
  await a.tap('#skip')
  await a.locator('#doorway', { hasText: 'My door' }).waitFor()
  assert.equal(await a.locator('#bar').evaluate((el) => el.style.width), '0%')
  await leave(a)
  console.log(
    'Mobile Continue restored the playroom, blocks and stink after leaving and reloading. Local Practise started fresh.',
  )

  await a.tap('#private')
  await a.tap('#create')
  await a.tap('#skip')
  const room = await a.textContent('#code')
  await playroom(a)
  await leave(a)
  await a.reload()
  await resume(a)
  await use(a, 'Stack block 2').waitFor()
  assert.equal(await a.textContent('#code'), room)
  // A second tab shares the save but cannot take over a game still being played.
  const second = await a.context().newPage()
  await second.goto(url)
  await second.click('#continueGame')
  await second.waitForSelector('#solo')
  await second.click('#toMenu')
  await second.close()
  await use(a, 'Stack block 2').waitFor()
  const b = await open()
  await b.click('#private')
  await b.fill('input', room.split(' ')[1])
  await b.click('form button')
  await b.click('#skip')
  await status(a, 'Private Server · 2 online')
  await leave(a)
  await status(b, '1 online')
  await resume(a)
  await status(b, '2 online')
  await use(a, 'Stack block 2').waitFor()
  await leave(b)
  await leave(a)
  console.log(
    'Private Server restored the same village alone and with a friend. Leaving freed the player slot immediately.',
  )

  await a.tap('#quick')
  await a.tap('#skip')
  await status(a, 'Quick Play')
  await playroom(a)
  await leave(a)
  await resume(a)
  await status(a, 'Quick Play')
  await use(a, 'Stack block 2').waitFor()
  await leave(a)
  await a.evaluate((key) => {
    const data = JSON.parse(localStorage.getItem(key))
    data.bookmark.until = Date.now() - 1
    localStorage.setItem(key, JSON.stringify(data))
  }, saveKey)
  await a.tap('#continueGame')
  await a.tap('#toMenu')
  await a.tap('#continueGame')
  await a.tap('#solo')
  await status(a, 'Local Practise')
  await use(a, 'Stack block 2').waitFor()
  await leave(a)
  assert.deepEqual(errors, [])
  console.log('Quick Play returned to the saved toy. An expired bookmark offered the same game solo.')
} finally {
  await browser.close()
}
