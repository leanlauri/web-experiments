import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { isolateAnalytics } from './isolateAnalytics.mjs'
import { Game, privateFrame } from '../src/village.js'
import { cycle } from '../src/daylight.js'
import { pads } from '../src/classGames.js'

// A real village simulation on a controlled clock, so the browser can see
// both day changes without waiting a whole week or changing a live village.
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL,
  args: ['--enable-unsafe-swiftshader'],
})
let timer, villageSocket
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  })
  const errors = []
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  page.setDefaultTimeout(10000)
  await page.addInitScript(() => Object.defineProperty(navigator, 'getGamepads', { value: () => [] }))
  const game = new Game()
  game.time = 4 * cycle - 30
  const p = game.addPlayer()
  await page.routeWebSocket('**/api/create', (socket) => {
    villageSocket = socket
    socket.onMessage((msg) => game.input(p.id, JSON.parse(msg)))
    socket.send(JSON.stringify({ id: p.id, room: 'ABCDEF', code: 'ABCDEF' }))
    timer = setInterval(() => {
      game.tick()
      game.tick()
      socket.send(JSON.stringify(privateFrame(game.frame(), p.id)))
    }, 66)
  })
  await isolateAnalytics(page)
  await page.goto(process.env.GAME_URL || 'http://127.0.0.1:5173/')
  await page.tap('#private')
  await page.tap('#create')
  await page.tap('#skip')
  await page.tap('#schoolDay')
  await page.tap('#learn')
  await page.locator('#register', { hasText: 'Thursday' }).waitFor()
  assert.equal(await page.locator('#fridayFun').count(), 0)
  game.time = 4 * cycle
  await page.locator('#register', { hasText: /Friday · Try one activity · (6:00|5:5\d) left/ }).waitFor()
  await page.tap('#fridayFun')
  assert.equal(await page.locator('#rush').count(), 0)
  await page.tap('#pairs')
  const cards = page.locator('.pairGrid button')
  assert.equal(await cards.count(), 8)
  assert.equal(p.attended, undefined)
  // Look at each toy once and remember the ones that did not match.
  const seen = new Map()
  for (let i = 0; i < 8; i += 2) {
    for (const index of [i, i + 1]) {
      const card = cards.nth(index)
      assert.equal(await card.textContent(), '?')
      await card.tap()
      const toy = (await card.getAttribute('aria-label')).split(', ')[1]
      assert.ok(toy)
      if (!seen.has(toy)) seen.set(toy, [])
      seen.get(toy).push(index)
    }
    await page.waitForFunction(() => !document.querySelector('.pairGrid .cream'))
  }
  assert.equal(seen.size, 4)
  await page.locator('#register', { hasText: 'Present' }).waitFor()
  for (const [a, b] of seen.values()) {
    if (await cards.nth(a).getAttribute('aria-disabled')) continue
    await cards.nth(a).tap()
    await cards.nth(b).tap()
  }
  await page.locator('#fridayHint', { hasText: 'Twin Pairs A+' }).waitFor()
  await page.tap('#specials')
  await page.waitForSelector('#pairs .grade')
  await page.tap('#cakes')
  await page.tap('#serve')
  assert.match(await page.textContent('#fridayHint'), /Choose an icing/)
  await page.setViewportSize({ width: 844, height: 390 })
  for (let i = 0; i < 3; i++) {
    await page.tap('[data-icing=pink]')
    const [, colour, treat] = (await page.textContent('#fridayHint')).match(/wants (\w+) icing and a (\w+)/)
    await page.tap('#bakery [data-icon=' + treat + ']')
    if (!i) {
      await page.tap('[data-icing=' + (colour === 'pink' ? 'sky' : 'pink') + ']')
      await page.tap('#serve')
      assert.match(await page.textContent('#fridayHint'), /Nearly!/)
    }
    await page.tap('[data-icing=' + colour + ']')
    await page.tap('#serve')
  }
  await page.locator('#fridayHint', { hasText: 'Cupcake Club A+' }).waitFor()
  await page.tap('#specials')
  await page.waitForSelector('#cakes .grade')
  await page.tap('#report')
  await page.tap('#backPlay')
  console.log('Thursday to Friday, remote attendance and both Friday desk grades passed')
  await page.tap('#schoolDay')
  await page.tap('#attend')
  await page.tap('#fridayFun')
  await page.tap('#rush')
  await page.waitForSelector('#classStatus[data-cue=rush]')
  const room = game.games.rush
  for (let i = 0; i < 3; i++) {
    const target = pads[room.target]
    p.classroom.x = target.x
    p.classroom.z = target.z
    await page.keyboard.down('w')
    await page.locator('#classStatus', { hasText: i === 2 ? 'A+!' : i + 1 + '/3' }).waitFor()
    await page.keyboard.up('w')
    if (i < 2) {
      game.time = room.next
      await page.waitForSelector('#classStatus[data-cue=rush]')
    }
  }
  await page.tap('#use')
  await page.tap('#diploma')
  for (const name of ['Rainbow Rush', 'Twin Pairs', 'Cupcake Club'])
    assert.ok((await page.textContent('#honours')).includes(name))
  await page.tap('#report')
  await page.tap('#fridayFun')
  await page.tap('#cakes')
  game.time = 5 * cycle
  await page.locator('#register', { hasText: 'Saturday' }).waitFor()
  await page.waitForSelector('#art')
  assert.equal(await page.locator('#fridayFun, #fridayActivity').count(), 0)
  console.log('Rainbow Rush, Friday certificate and Saturday rollover passed')
  await page.tap('#art')
  await page.tap('#nextArt')
  const artists = page.locator('[data-artist]')
  const secondPage = await artists.allTextContents()
  // The initial reply can take longer than the first page turn.
  villageSocket.send(JSON.stringify({ artWall: [] }))
  await page.tap('#nextArt')
  assert.notDeepEqual(await artists.allTextContents(), secondPage)
  await page.tap('#prevArt')
  assert.deepEqual(await artists.allTextContents(), secondPage)
  assert.deepEqual(errors, [])
  console.log('A delayed Art reply kept the same page of portraits')
} finally {
  clearInterval(timer)
  await browser.close()
}
