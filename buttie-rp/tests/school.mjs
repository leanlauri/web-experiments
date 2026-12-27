import { dayLength } from '../src/daylight.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { watchSockets } from './continuity.mjs'
import { isolateAnalytics } from './isolateAnalytics.mjs'

const url = process.env.GAME_URL || 'http://127.0.0.1:5173/'
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL,
  args: ['--enable-unsafe-swiftshader'],
})
const errors = []
async function open(mobile) {
  const page = await browser.newPage({
    viewport: mobile ? { width: 390, height: 844 } : { width: 960, height: 620 },
    hasTouch: mobile,
    isMobile: mobile,
  })
  page.setDefaultTimeout(12000)
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(() => Object.defineProperty(navigator, 'getGamepads', { value: () => [] }))
  await watchSockets(page)
  await isolateAnalytics(page)
  await page.goto(url)
  return page
}
try {
  const local = await open(false)
  await local.click('#local')
  await local.click('#skip')
  await local.locator('#clock', { hasText: /Day · Night in (6:00|5:5\d)/ }).waitFor()
  await local.click('#schoolDay')
  assert.equal(await local.locator('#skipSchool').count(), 0)
  await local.click('#breakfast')
  await local.click('[data-food=berry]')
  await local.waitForSelector('#skipSchool')
  await local.keyboard.press('Escape')
  await local.keyboard.press('l')
  await local.click('#skipSchool')
  await local.waitForSelector('#hud[data-school=sling]', { timeout: 3000 })
  await local.waitForSelector('#hud[data-school=timeout]')
  await local.locator('#register', { hasText: 'Late' }).waitFor()
  await local.close()
  console.log('Local breakfast, reopened choice, immediate flight and time out passed')

  const [a, b] = await Promise.all([open(true), open(false)])
  await a.tap('#private')
  await a.tap('#create')
  await a.tap('#skip')
  const code = (await a.textContent('#code')).split(' ')[1]
  await b.click('#private')
  await b.fill('input', code)
  await b.click('form button')
  await b.click('#skip')
  for (const pupil of [a, b])
    await pupil.locator('#clock', { hasText: /Day · Night in (6:00|5:\d\d)/ }).waitFor()
  await a.locator('#schoolDay', { hasText: 'Monday · School time' }).tap()
  await a.tap('#breakfast')
  await a.tap('[data-food=pancakes]')
  await a.locator('#tip', { hasText: 'Mmm, pancakes!' }).waitFor()
  await a.tap('#skipSchool')
  await a.waitForSelector('#hud[data-school=sling]', { timeout: 3000 })
  await b.locator('#schoolDay', { hasText: 'Monday · School time' }).waitFor()
  await a.waitForSelector('#hud[data-school=timeout]')
  await a.locator('#register', { hasText: 'Late' }).waitFor()
  console.log('Skipping after pancakes sent just the mobile player to school before sunset')
  // Looking at the desk without trying any work still misses the bell.
  await b.keyboard.press('l')
  await b.click('#attend')
  await b.click('[data-subject="0"]')
  await a.tap('#art')
  await a.tap('[data-ink="3"]')
  await a.tap('#stampArt')
  await a.tap('#undoArt')
  await a.tap('#paper')
  await a.tap('#saveArt')
  await a.locator('#artHint', { hasText: 'Picture saved' }).waitFor()
  assert.match(await a.textContent('#artHint'), /1 \/ 3 colours/)
  await a.locator('#register', { hasText: 'Present' }).waitFor()
  for (const ink of [1, 4]) {
    await a.tap('[data-ink="' + ink + '"]')
    await a.tap('#stampArt')
  }
  await a.tap('#saveArt')
  await a.locator('#artHint', { hasText: 'Art A+' }).waitFor()
  await a.tap('#report')
  await a.waitForSelector('#art .grade')
  await a.tap('#music')
  await a.tap('[data-note="3"]')
  await a.locator('#hint', { hasText: 'Try' }).waitFor()
  for (const n of [0, 1, 2]) await a.tap('[data-note="' + n + '"]')
  await a.locator('#hint', { hasText: 'Perfect tune' }).waitFor()
  await a.tap('#report')
  await a.tap('#music')
  assert.equal(await a.locator('#melody span').count(), 4)
  for (const notes of [
    [3, 2, 1, 0],
    [0, 2, 1, 3, 2],
    [0, 0, 2, 2, 3, 3, 2],
  ]) {
    for (const n of notes) await a.tap('[data-note="' + n + '"]')
    await a.locator('#hint', { hasText: 'Perfect tune' }).waitFor()
    if (notes.length < 7) await a.tap('#listen')
  }
  await a.locator('#hint', { hasText: 'Music A+' }).waitFor()
  await a.tap('#report')
  await a.waitForSelector('#music .grade')
  assert.equal(await a.locator('#diploma').count(), 0)
  await a.tap('#classRun')
  await a.waitForSelector('#hud[data-school=running]')
  await a.evaluate(() => {
    window.villageSocket.addEventListener('message', ({ data }) => {
      const frame = JSON.parse(data)
      window.runners = frame.players?.filter((p) => p.classroom).map((p) => p.classroom)
    })
  })
  await a.locator('#classStatus', { hasText: 'tagged you!' }).waitFor()
  console.log('Art and Music A+ grades, saved tune progress and a plush tagging the player passed')
  await b.waitForSelector('#hud[data-school=sling]', { timeout: (dayLength + 15) * 1000 })
  await b.keyboard.press('t')
  await b.waitForSelector('#hud[data-school=timeout]')
  await b.locator('#classStatus', { hasText: 'Time out' }).waitFor()
  await b.keyboard.press('r')
  await b.waitForSelector('#lessons')
  await b.click('[data-subject="0"]')
  await b.click('[data-answer="1"]')
  await b.locator('#register', { hasText: 'Present' }).waitFor()
  await b.click('#report')
  await b.click('#classRun')
  await b.waitForSelector('#hud[data-school=running]')
  await a.waitForFunction(() => window.runners?.length === 2)
  await b.keyboard.down('w')
  await a.waitForFunction(() => window.runners?.[1]?.z < 1)
  await b.keyboard.up('w')
  async function switchGame(id) {
    await Promise.all([a.tap('#use'), b.click('#use')])
    await Promise.all([a.tap('#' + id), b.click('#' + id)])
    await a.waitForFunction(
      (mode) => window.runners?.length === 2 && window.runners.every((c) => c.mode === mode),
      id,
    )
  }
  await switchGame('hunt')
  for (let i = 0; i < 6; i++) {
    const key = i % 2 ? 'a' : 'd'
    await a.keyboard.down(key)
    await a.waitForFunction(
      (direction) => window.runners[0].x * direction > 5.6 || window.runners[0].score >= 3,
      i % 2 ? -1 : 1,
    )
    await a.keyboard.up(key)
    if (await a.evaluate(() => window.runners[0].score >= 3)) break
  }
  await a.locator('#classStatus', { hasText: 'A+!' }).waitFor()
  await b.locator('#classStatus', { hasText: '12/12 stars' }).waitFor()
  await switchGame('dance')
  for (const key of ['d', 'a', 'd']) {
    await a.waitForSelector('[data-cue=dance]')
    await a.keyboard.down(key)
    await a.waitForSelector('[data-cue=freeze]')
    await a.keyboard.up(key)
    await b.waitForSelector('[data-cue=freeze]')
  }
  await a.locator('#classStatus', { hasText: 'A+!' }).waitFor()
  await b.click('#use')
  await b.waitForSelector('#lessons')
  assert.equal(await b.locator('.grade').count(), 0)
  await b.click('#close')
  await a.tap('#use')
  await a.tap('#diploma')
  assert.deepEqual(await a.locator('#honours span').allTextContents(), [
    'Art A+',
    'Music A+',
    'Star hunt A+',
    'Freeze dance A+',
  ])
  await a.tap('#report')
  console.log('Shared Star hunt and Freeze dance, individual scores and four new certificate grades passed')
  await a.tap('#classRun')
  await a.waitForSelector('#hud[data-school=running]')
  await a.tap('#doorway')
  await a.locator('#use', { hasText: 'Enter Forest School' }).waitFor()
  await a.tap('#doorway')
  await a.locator('#use', { hasText: 'Enter home' }).tap()
  await a.tap('#playroom')
  await a.tap('#toys')
  await a.tap('[data-play="remote"]')
  await a.locator('#heading', { hasText: 'Remote learning' }).waitFor()
  await a.waitForSelector('#art .grade')
  await a.waitForSelector('#music .grade')
  await a.tap('#backPlay')
  await a.locator('#playroom', { hasText: 'Back to house' }).waitFor()
  for (const page of [a, b]) {
    await page.click('#menu')
    await page.click('#exit')
  }
  assert.deepEqual(errors, [])
  console.log(
    'Art, music, late bell, slingshot, time out, two runners in one classroom and playroom learning passed',
  )
} finally {
  await browser.close()
}
