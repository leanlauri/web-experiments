import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { isolateAnalytics } from './isolateAnalytics.mjs'
import { watchSockets } from './continuity.mjs'
import { schoolKey } from '../src/schoolwork.js'
import { languageKey } from '../src/language.js'

const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL,
  args: ['--enable-unsafe-swiftshader'],
})
const errors = []
async function open(phone) {
  const page = await browser.newPage({
    locale: 'el-GR',
    ...(phone
      ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }
      : { viewport: { width: 1080, height: 710 } }),
  })
  await isolateAnalytics(page)
  await watchSockets(page)
  page.setDefaultTimeout(15000)
  page.on('pageerror', (err) => errors.push(err.message))
  await page.addInitScript(() => Object.defineProperty(navigator, 'getGamepads', { value: () => [] }))
  await page.goto(process.env.GAME_URL || 'http://127.0.0.1:5173/')
  await page.waitForSelector('#language')
  return page
}
async function tap(page, ...buttons) {
  for (const id of buttons) await page.click('#' + id)
}
async function choose(page, lang, playing = false) {
  const current = await page.getAttribute('html', 'data-locale')
  await tap(page, playing ? 'menuLanguage' : 'language')
  assert.deepEqual(await page.locator('#languages button').allTextContents(), [
    'English',
    'Suomi',
    'Ελληνικά',
    'Pig Latin',
  ])
  assert.equal(await page.getAttribute('#languages [aria-pressed=true]', 'data-language'), current)
  await page.click('#languages [data-language="' + lang + '"]')
  assert.equal(await page.getAttribute('html', 'lang'), lang === 'pig' ? 'en-x-piglatin' : lang)
  assert.equal(await page.evaluate((key) => localStorage.getItem(key), languageKey), lang)
}

try {
  const [a, b] = await Promise.all([open(true), open(false)])
  assert.equal(await a.textContent('#quick'), 'Quick Play')
  await choose(a, 'fi')
  await a.reload()
  await a.locator('#quick', { hasText: 'Pikapeli' }).waitFor()
  assert.equal(await a.textContent('#language'), 'Suomi')
  assert.equal(await a.getAttribute('#help', 'aria-label'), 'Peliohjeet')
  await tap(a, 'private', 'create')
  await a.locator('#words', { hasText: 'Missä omistajani on' }).waitFor()
  await tap(a, 'skip')
  const code = (await a.textContent('#code')).split(' ')[1]
  assert.match(code, /^[A-Z2-9]{6}$/)
  assert.equal(await a.textContent('#code'), 'Huone ' + code + ' · Kopioi')

  await choose(b, 'pig')
  assert.equal(await b.textContent('#quick'), 'Ickquay Ayplay')
  await tap(b, 'private')
  await b.fill('input', code)
  await b.click('form button')
  await tap(b, 'skip')
  await a.locator('#mode', { hasText: '2 paikalla' }).waitFor()
  await b.locator('#mode', { hasText: '2 onlineway' }).waitFor()
  await b.evaluate(() => {
    window.originalSocket = window.villageSocket
  })
  await tap(b, 'menu')
  await choose(b, 'el', true)
  assert.equal(await b.textContent('#resume'), 'Συνέχισε')
  await tap(b, 'resume')
  await b.locator('#mode', { hasText: '2 σε σύνδεση' }).waitFor()
  assert.equal(await b.textContent('#code'), 'Δωμάτιο ' + code + ' · Αντιγραφή')
  assert.equal(await a.textContent('#language'), 'Suomi')
  await tap(b, 'schoolDay', 'attend')
  await b.click('[data-subject="1"]')
  const answer = (i) => b.click('[data-answer="' + i + '"]')
  await answer(0)
  assert.match(await b.textContent('#hint'), /Butko/)
  await answer(1)
  assert.equal(await b.textContent('[data-answer="0"]'), 'Νυχτερίδα')
  await answer(0)
  await answer(2)
  assert.equal(await b.textContent('.award strong'), 'A+')
  assert.match(await b.textContent('#heading'), /Ανάγνωση/)
  await tap(b, 'continue', 'clubs', 'spelling')
  const letters = await b.locator('[data-pick]').allTextContents()
  assert.ok(letters.length && letters.every((c) => /^[Α-Ω]$/.test(c)))
  await tap(b, 'close', 'menu')
  await choose(b, 'en', true)
  await tap(b, 'resume')
  assert.equal(await b.textContent('#code'), 'Room ' + code + ' · Copy')
  assert.equal(await b.textContent('#actions [data-action=jump] span'), 'Jump')
  assert.equal(await b.evaluate((key) => JSON.parse(localStorage.getItem(key))[1], schoolKey), 3)
  assert.ok(
    await b.evaluate(
      () =>
        window.originalSocket === window.villageSocket && window.villageSocket.readyState === WebSocket.OPEN,
    ),
  )
  await a.locator('#mode', { hasText: '2 paikalla' }).waitFor()
  for (const page of [a, b]) await tap(page, 'menu', 'exit', 'skip')
  assert.equal(await a.textContent('#quick'), 'Pikapeli')
  assert.equal(await b.textContent('#quick'), 'Quick Play')
  assert.deepEqual(errors, [])
  console.log(
    'Passed all four languages, saved preference, captions, two-player switching, reading A+ and spelling.',
  )
} finally {
  await browser.close()
}
