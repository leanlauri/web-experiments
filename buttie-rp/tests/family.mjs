import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { isolateAnalytics } from './isolateAnalytics.mjs'
import { newcomers, twinName } from '../src/family.js'
import { clubs } from '../src/clubs.js'
import { rooms } from '../src/house.js'

const url = process.env.GAME_URL || 'http://127.0.0.1:5173/'
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL,
  args: ['--enable-unsafe-swiftshader'],
})
const errors = []
async function open(phone = false) {
  const page = await browser.newPage(
    phone
      ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }
      : { viewport: { width: 1100, height: 720 } },
  )
  page.on('pageerror', (err) => {
    errors.push(err.message)
    console.error(err.message)
  })
  page.setDefaultTimeout(12500)
  await page.addInitScript(() => Object.defineProperty(navigator, 'getGamepads', { value: () => [] }))
  await isolateAnalytics(page)
  await page.goto(url)
  return page
}
const click = async (p, ...selectors) => {
  for (const selector of selectors) await p.click(selector)
}
try {
  const a = await open(true)
  await click(a, '#closet')
  await a.waitForFunction(() => document.querySelector('#outfit')?.width > 300)
  for (const name of [...newcomers, 'Butko', 'Butmin']) {
    await a.tap('[data-character="' + name + '"]')
    assert.equal(await a.textContent('#pair'), 'My twin · ' + twinName(name))
    await a.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    )
  }
  await click(a, '#done', '#private', '#create', '#skip')
  await a.waitForSelector('#world[aria-label="Playing as Butmin"]')
  const code = (await a.textContent('#code')).split(' ')[1]
  await click(a, '#doorway')
  await a.locator('#use', { hasText: 'Enter home' }).tap()
  const prompts = [
    'Take a nap',
    'Brush teeth',
    'Sit on sofa',
    'Choose food',
    'Take a nap',
    'Take a nap',
    'Read a story',
    'Play the piano',
    'Meet Butsley',
    'Family fun',
  ]
  for (const i of [1, 4, 5, 6, 7, 0, 2, 3, 9, 8]) {
    await a.locator('#trail', { hasText: 'Rooms' }).tap()
    const choice = a.locator('[data-room="' + i + '"]')
    assert.equal(await choice.textContent(), rooms[i][0])
    await choice.tap()
    const prompt = a.locator('#use', { hasText: prompts[i] })
    await prompt.waitFor()
    if ([1, 4, 5, 6, 7].includes(i)) {
      await prompt.tap()
      if (i === 4 || i === 5) await a.locator('#use', { hasText: 'Wake up' }).waitFor()
      else await prompt.waitFor({ state: 'hidden' })
    }
  }
  console.log('Wardrobe, twins, all ten room shortcuts, extra beds, brushing, story and piano passed')
  await click(a, '#schoolDay', '#attend')
  await a.locator('#teacher', { hasText: "Okay class, we've got some new characters." }).waitFor()
  await click(a, '#clubs')
  for (const id of Object.keys(clubs)) {
    if (id === 'garden') continue
    await a.locator('#' + id).click()
    await a.waitForSelector('#lessons[data-lesson="' + id + '"] .clubChoices')
    await a.click('#clubs')
  }
  await a.click('#garden')
  for (let round = 0; round < 3; round++) {
    for (const name of ['Seed', 'Water', 'Sun', 'Pick'])
      await a.click('[data-pick][aria-label="' + name + '"]')
  }
  await a.locator('.award', { hasText: 'A+' }).waitFor()
  await a.locator('#register', { hasText: 'Present' }).waitFor()
  await click(a, '#clubs')
  await a.waitForSelector('#garden .grade')
  await click(a, '#mail')
  await a.locator('#classStatus', { hasText: 'Class post' }).waitFor()
  assert.equal(await a.locator('#quietCorner').count(), 0)
  console.log('Mrs. Key, a club grade, attendance and Class post without timeout notices passed')
  await click(a, '#use', '#art')
  const b = await open()
  await click(b, '#private')
  await b.fill('input', code)
  await click(b, 'form button', '#skip', '#schoolDay', '#attend', '#art')
  await click(a, '[data-artist="Butsley"]', '#shareArt')
  const picture = b.locator('#artCards canvas[aria-label="Butmin painted a picture"]')
  await picture.waitFor()
  assert.ok(
    await picture.evaluate((canvas) =>
      canvas
        .getContext('2d')
        .getImageData(0, 0, 304, 144)
        .data.some((x) => x),
    ),
  )
  await click(a, '#report')
  await picture.waitFor({ state: 'detached' })
  console.log('Private portrait received by a second player and removed on leaving Art')
  await click(a, '#classRun')
  await a.locator('#classStatus', { hasText: 'Class tag' }).waitFor()
  await click(b, '#report', '#helpers')
  await b
    .locator('.familyLine', { hasText: 'Who wants to look after Butmin and Butsley together?' })
    .waitFor()
  await click(b, '#volunteer')
  await b.locator('#use', { hasText: 'Family fun' }).waitFor()
  for (const name of ['Butko', 'Butmin', 'Butsley']) await b.locator('.name', { hasText: name }).waitFor()
  await click(b, '#use', '[data-family=picnic]')
  await b.locator('#tip', { hasText: '1/3' }).waitFor()
  await click(b, '#menu', '#exit', '#skip', '#continueGame')
  await b.locator('#use', { hasText: 'Family fun' }).waitFor()
  await click(b, '#use')
  await b.locator('#content', { hasText: 'Play together' }).waitFor()
  await click(b, '[data-family=disco]')
  await b.locator('#tip', { hasText: '2/3' }).waitFor()
  await click(b, '#trail', '#roomCamp', '[data-guest="Bear"]')
  await b.locator('#friends', { hasText: 'Sleepover' }).waitFor()
  await b.locator('.name', { hasText: 'Bear' }).waitFor()
  await click(b, '#friends', '[data-family=lightsOut]')
  await b.locator('#tip', { hasText: 'Thank you for looking after' }).waitFor()
  await b.locator('#use', { hasText: 'Wake up' }).waitFor()
  await b.locator('#clock', { hasText: 'Day' }).waitFor()
  await click(b, '#use')
  await b.locator('#use', { hasText: 'Sleepover' }).waitFor()
  await click(b, '#friends', '[data-family=endCamp]')
  await b.locator('#friends', { hasText: 'Friends & trips' }).waitFor()
  await click(a, '#use', '#hunt')
  await a.locator('#classStatus', { hasText: 'Star hunt' }).waitFor()
  assert.doesNotMatch(await a.innerText('#hud'), /Time out|Late for school/i)
  await click(a, '#menu', '#exit')
  await click(b, '#menu', '#exit')
  assert.deepEqual(errors, [])
  console.log(
    'Class tag, Star hunt, volunteering, Continue, both twins and a sleepover without changing shared time passed',
  )
} finally {
  await browser.close()
}
