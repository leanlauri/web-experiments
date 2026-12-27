import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { isolateAnalytics } from './isolateAnalytics.mjs'

const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL,
  args: ['--enable-unsafe-swiftshader'],
})
const errors = []
async function open(mobile) {
  const page = await browser.newPage({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1080, height: 690 },
    isMobile: mobile,
    hasTouch: mobile,
  })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (msg) => {
    if (msg.text().includes('Shader Error')) errors.push(msg.text())
  })
  page.setDefaultTimeout(15000)
  await page.addInitScript(() => Object.defineProperty(navigator, 'getGamepads', { value: () => [] }))
  await isolateAnalytics(page)
  await page.goto(process.env.GAME_URL || 'http://127.0.0.1:5173/')
  return page
}
async function press(p, ...selectors) {
  for (const selector of selectors) await p.click(selector)
}
const expectText = (p, selector, hasText) => p.locator(selector, { hasText }).waitFor()
const country = async (p, name) => {
  await press(p, '#friends', '#trips', `[data-kind=${name}]`)
  await expectText(p, '#friends', name)
  await expectText(p, '#tripInfo', '0 / 5')
}
try {
  const a = await open(true)
  await press(a, '#local', '#skip')
  for (const [i, name] of ['Zip', 'Snorlax', 'William', 'Ferrandina'].entries()) {
    await press(a, '#friends', `[data-host="${i}"]`, '[data-go=porch]')
    const sign = a.locator('.plaque.friend', { hasText: name + '’s house' })
    await sign.waitFor()
    const { x, y, width, height } = await sign.boundingBox()
    assert.ok(x >= 0 && x + width <= 390 && y > 0 && y + height <= 844)
    await expectText(a, '#use', 'Visit ' + name)
    await press(a, '#use')
    assert.equal(await a.locator('[data-go=playdate]').count(), 0)
    await press(a, '[data-go=visit]')
    await expectText(a, '#doorway', name + ' · Go outside')
    await press(a, '#playroom', '#toys', '[data-play=blocks]', '#use')
    await expectText(a, '#use', 'Stack block 2')
    await press(a, '#doorway')
    await expectText(a, '#use', 'Visit ' + name)
  }
  console.log('All four mobile porch signs, visits, playrooms and exits passed')
  await press(a, '#menu', '#exit', '#skip', '#private', '#create', '#skip')
  const code = (await a.textContent('#code')).split(' ')[1]
  await press(a, '#friends', '#calendar', '[data-go=remote]', '#art', '#stampArt')
  await expectText(a, '#register', 'Present')
  await press(a, '#close', '#friends', '#calendar', '[data-kind=weekend]')
  await expectText(a, '#schoolDay', 'Saturday · Home')
  await press(a, '#friends')
  assert.equal(await a.locator('#trips').count(), 0)
  await press(a, '[data-host="0"]', '[data-go=playdate]')
  await expectText(a, '#friends', 'Playdate · Zip')
  await press(a, '#friends', '[data-go=party]')
  await expectText(a, '#tip', 'Dance with Zip')
  await press(a, '#friends', '[data-go=sleepover]')
  await expectText(a, '#friends', 'Sleepover · Zip')
  await press(a, '#friends', '[data-go=bedtime]')
  await expectText(a, '#use', 'Wake up')
  await press(a, '#friends', '[data-kind=tomorrow]')
  await expectText(a, '#schoolDay', 'Sunday · Home')
  console.log('Weekend playdate, dance and sleepover through dawn passed')
  await press(a, '#friends', '#calendar', '[data-kind=Winter]')
  await expectText(a, '#schoolDay', 'Half-term')
  await country(a, 'Finland')
  await expectText(a, '#tripInfo', 'Lots of snow')
  await a.keyboard.down('w')
  await expectText(a, '#tripInfo', '1 / 5')
  await a.keyboard.up('w')
  for (const weather of ['Barely any snow', 'Some snow']) {
    await press(a, '#doorway')
    await expectText(a, '#friends', 'Friends & trips')
    await press(a, '#friends', '#calendar', '[data-kind=tomorrow]')
    await expectText(a, '#schoolDay', weather.startsWith('Barely') ? 'Thursday' : 'Friday')
    await country(a, 'Finland')
    await expectText(a, '#tripInfo', weather)
  }
  console.log('Winter half-term, collecting a star and all three Finnish forecasts passed')
  const b = await open(false)
  const socket = b.waitForEvent('websocket')
  await b.click('#private')
  await b.fill('input', code)
  await press(b, 'form button', '#skip')
  await expectText(b, '#mode', '2 online')
  await expectText(b, '#schoolDay', 'Half-term')
  await press(b, '#friends', '#calendar')
  assert.equal(await b.locator('[data-go=calendar]').count(), 0)
  await b.click('#close')
  await country(b, 'Finland')
  const shared = async (name) =>
    (await socket).waitForEvent(
      'framereceived',
      ({ payload }) => JSON.parse(payload).players?.filter((p) => p.trip === name).length === 2,
    )
  await shared('Finland')
  await expectText(b, '.name', 'Butty 1')
  for (const p of [a, b]) {
    await press(p, '#doorway')
    await expectText(p, '#friends', 'Friends & trips')
    await country(p, 'Spain')
    await expectText(p, '#tripInfo', 'Sunny beach')
  }
  await shared('Spain')
  await expectText(b, '.name', 'Butty 1')
  for (const p of [a, b]) await press(p, '#doorway', '#menu', '#exit', '#skip')
  assert.deepEqual(errors, [])
  console.log('Two players shared Finland and Spain in the same private village')
} finally {
  await browser.close()
}
