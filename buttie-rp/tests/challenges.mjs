import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { watchSockets } from './continuity.mjs'
import { isolateAnalytics } from './isolateAnalytics.mjs'
import { schoolKey, activities } from '../src/schoolwork.js'
import { directions, walk, challenges } from '../src/challenges.js'

const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL,
  args: ['--enable-unsafe-swiftshader'],
})
const errors = []
async function open(phone) {
  const page = await browser.newPage(
    phone
      ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }
      : { viewport: { width: 1000, height: 670 } },
  )
  await isolateAnalytics(page)
  await watchSockets(page)
  page.setDefaultTimeout(15000)
  page.on('pageerror', (err) => errors.push(err.message))
  await page.addInitScript(() => Object.defineProperty(navigator, 'getGamepads', { value: () => [] }))
  await page.goto(process.env.GAME_URL || 'http://127.0.0.1:5173/')
  return page
}
async function tap(p, ...ids) {
  for (const id of ids) await p.click('#' + id)
}
async function playDesk(p, id) {
  await tap(p, id)
  const pick = (choice) => p.click('[data-choice="' + choice + '"]')
  for (let i = 0; i < 3; i++) {
    if (id === 'tellTime') {
      const [hour, minute] = (await p.getAttribute('.clockFace', 'aria-label')).match(/\d+/g).map(Number)
      if (!i) {
        await pick((hour % 12) + 1 + ':00')
        await p.locator('#clubHint', { hasText: 'short hand' }).waitFor()
        await p.locator('#register', { hasText: 'Present' }).waitFor()
      }
      await pick(hour + ':' + String((minute % 12) * 5).padStart(2, '0'))
    }
    if (id === 'mix') {
      const colours = {
        Purple: ['Blue', 'Red'],
        Pink: ['Red', 'White'],
        Green: ['Yellow', 'Blue'],
        Orange: ['Red', 'Yellow'],
        'Sky blue': ['White', 'Blue'],
      }
      for (const value of colours[await p.textContent('.colourTarget')]) await pick(value)
    }
    if (id === 'memory') {
      const tray = () =>
        p.locator('.toyTray span').evaluateAll((nodes) => nodes.map((el) => el.getAttribute('aria-label')))
      const before = await tray()
      await tap(p, 'hideToy')
      const after = await tray()
      await pick(before.find((name) => !after.includes(name)))
    }
    if (id === 'maze') {
      const cells = await p
        .locator('.forestMaze span')
        .evaluateAll((nodes) =>
          nodes.map((el) =>
            el.classList.contains('here')
              ? 'P'
              : el.classList.contains('tree')
                ? '#'
                : el.children.length
                  ? '*'
                  : '.',
          ),
        )
      const paths = new Map([[cells.indexOf('P'), []]])
      for (const [pos, path] of paths) {
        for (const key of Object.keys(directions)) {
          const next = walk(cells, pos, key)
          if (!paths.has(next)) paths.set(next, [...path, key])
        }
      }
      for (const move of paths.get(cells.indexOf('*'))) {
        if (i === 1) await p.keyboard.press('Arrow' + move)
        else await p.tap('[data-move="' + move + '"]')
      }
    }
  }
  await p.locator('.award', { hasText: 'A+' }).waitFor()
  await tap(p, 'again', 'challenges')
  await p.waitForSelector('#' + id + ' .grade')
}

try {
  const [a, b] = await Promise.all([open(true), open(false)])
  const ids = [...Object.keys(challenges), 'race', 'bubbles']
  await a.evaluate(
    ({ key, old }) => {
      localStorage.setItem(key, '[3,3,3]')
      for (const id of old) localStorage.setItem(key + '-' + id, 'A+')
    },
    { key: schoolKey, old: Object.keys(activities).filter((id) => !ids.includes(id)) },
  )
  await tap(a, 'private', 'create', 'skip')
  const code = (await a.textContent('#code')).split(' ')[1]
  await tap(b, 'private')
  await b.fill('input', code)
  await b.click('form button')
  await tap(b, 'skip', 'schoolDay', 'attend', 'challenges')
  await tap(a, 'schoolDay', 'attend', 'diploma')
  assert.equal(await a.locator('#honours span').count(), 17)
  await tap(a, 'report', 'clubs', 'roll')
  await a.locator('#classList .away', { hasText: 'Angry Rainbow' }).waitFor()
  await tap(a, 'report', 'art')
  const artists = new Set()
  for (let i = 0; i < 4; i++) {
    for (const artist of await a.locator('[data-artist]').allTextContents()) artists.add(artist)
    await tap(a, 'nextArt')
  }
  assert.equal(artists.size, 10)
  assert.ok(!artists.has('Angry Rainbow'))
  await tap(a, 'report', 'challenges')
  await a.evaluate(() => {
    window.villageSocket.addEventListener('message', ({ data }) => {
      const frame = JSON.parse(data)
      if (frame.players) window.frame = frame
    })
  })
  async function join(mode) {
    await Promise.all([a, b].map((p) => tap(p, mode)))
    await a.waitForFunction(
      (mode) => window.frame?.players.filter((p) => p.classroom?.mode === mode).length === 2,
      mode,
    )
    for (const p of [a, b]) assert.equal(await p.locator('#quietCorner').count(), 0)
  }
  await join('race')
  for (const [index, key] of ['d', 'a', 'd'].entries()) {
    await a.keyboard.down(key)
    await a.waitForFunction((i) => window.frame.players[0].classroom.score > i, index)
    await a.keyboard.up(key)
  }
  await a.locator('#classStatus', { hasText: 'A+!' }).waitFor()
  assert.doesNotMatch(await a.innerText('#hud'), /Time out|Late for school/i)
  assert.match(await b.innerText('#classStatus'), /0\/3/)
  console.log(
    'Two players in Ribbon race, old grades intact, morning roll call and no mid-game timeouts passed',
  )
  await Promise.all([a, b].map((p) => tap(p, 'use', 'challenges')))
  await join('bubbles')
  for (let i = 0; i < 12; i++) {
    const dir = i % 2 ? -1 : 1,
      key = dir === 1 ? 'd' : 'a'
    await a.keyboard.down(key)
    await a.waitForFunction((dir) => {
      const c = window.frame.players[0].classroom
      return c.x * dir > 6.8 || c.won
    }, dir)
    await a.keyboard.up(key)
    if (await a.evaluate(() => window.frame.players[0].classroom.won)) break
  }
  await a.locator('#classStatus', { hasText: 'A+!' }).waitFor()
  await b.locator('#classStatus', { hasText: /Class · ([3-9]|\d{2,}) popped/ }).waitFor()
  assert.match(await b.textContent('#classStatus'), /You 0\/3/)
  console.log('Shared bubble pops and separate grades passed')
  await tap(b, 'use', 'challenges')
  assert.equal(await b.locator('.grade').count(), 0)
  await tap(b, 'report', 'clubs', 'roll')
  await tap(a, 'use', 'challenges')
  for (const id of Object.keys(challenges)) await playDesk(a, id)
  assert.equal(await a.locator('.grade').count(), 6)
  await tap(a, 'report', 'diploma')
  assert.equal(await a.locator('#honours span').count(), 23)
  await b.waitForSelector('#classList .away', { state: 'detached', timeout: 47000 })
  assert.equal(await b.locator('#classList div').count(), 9)
  console.log('Four desk challenges, replay, all 23 grades and the classmate returning passed')
  for (const page of [a, b]) await tap(page, 'close', 'menu', 'exit')
  await a.reload()
  await tap(a, 'local', 'skip', 'schoolDay', 'learn', 'challenges')
  assert.equal(await a.locator('.grade').count(), 4)
  assert.equal(await a.locator('#race,#bubbles').count(), 0)
  await tap(a, 'report', 'diploma')
  assert.equal(await a.locator('#honours span').count(), 23)
  assert.deepEqual(errors, [])
  console.log('A+ grades survived reload and remote learning showed the four desk challenges')
} finally {
  await browser.close()
}
