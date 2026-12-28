import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { isolateAnalytics } from './isolateAnalytics.mjs'
import { watchSockets } from './continuity.mjs'

const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL,
  args: ['--enable-unsafe-swiftshader'],
})
const errors = []
async function open(phone = false) {
  const page = await browser.newPage(
    phone
      ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }
      : { viewport: { width: 1040, height: 730 } },
  )
  await isolateAnalytics(page)
  await watchSockets(page)
  page.setDefaultTimeout(15500)
  page.on('pageerror', (err) => errors.push(err.message))
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'getGamepads', { value: () => [] })
    window.WebSocket = class extends WebSocket {
      constructor(...args) {
        super(...args)
        this.addEventListener('message', ({ data }) => {
          const packet = JSON.parse(data)
          if (packet.players) window.frame = packet
        })
      }
    }
  })
  await page.goto(process.env.GAME_URL || 'http://127.0.0.1:5173/')
  return page
}
async function tap(p, ...selectors) {
  for (const selector of selectors) await p.click(selector)
}
async function invite(p, id, kind) {
  await tap(p, '#friends', '#invitePlayers', '[data-player="' + id + '"] [data-invite="' + kind + '"]')
}
async function accept(p) {
  await p.waitForSelector('#friends.gold')
  await tap(p, '#friends', '#acceptInvite')
}
const guest = (p, id) => p.locator('#labels [data-guest="' + id + '"]')
const partySize = (page, n) =>
  page.waitForFunction((n) => (window.frame?.social?.party?.ids.length || 0) === n, n)
const groupAction = (page, action) =>
  page.waitForFunction(
    (action) =>
      window.frame.players
        .filter((p) => window.frame.social?.party?.ids.includes(p.id))
        .every((p) => p.activity === action) && window.frame.social?.party?.ids.length > 1,
    action,
  )
try {
  const [a, b, c] = await Promise.all([open(true), open(), open()])
  await tap(a, '#private', '#create', '#skip')
  const code = (await a.textContent('#code')).split(' ')[1]
  await tap(b, '#language', '[data-language=fi]', '#closet', '[data-character=Bear]', '#rename')
  await b.fill('#nickname', 'Peach')
  await tap(b, 'form button[type=submit]', '#done')
  for (const p of [b, c]) {
    await tap(p, '#private')
    await p.fill('input', code)
    await tap(p, 'form button', '#skip')
  }
  await a.locator('#mode', { hasText: '3 online' }).waitFor()
  await invite(a, 2, 'playdate')
  await b.waitForSelector('#friends.gold')
  assert.equal(await b.textContent('#friends span'), 'Kutsu!')
  assert.equal(await c.evaluate(() => window.frame.social), undefined)
  await accept(b)
  await partySize(a, 2)
  await guest(a, 2).waitFor()
  assert.equal(await guest(a, 2).textContent(), 'Peach')
  assert.equal(await guest(b, 1).textContent(), 'Butty 1')
  await c.waitForFunction(
    () => window.frame.players.filter((p) => p.inside && p.x === undefined).length === 2,
  )
  assert.equal(await c.locator('[data-guest]').count(), 0)
  await tap(a, '#friends', '[data-group=blocks]')
  await groupAction(b, 'blocks')
  await a.locator('#use', { hasText: 'Stack block 1' }).click()
  await b.waitForFunction(() => window.frame.players.find((p) => p.id === 2).toys?.stack === 1)
  await tap(b, '#use')
  await a.locator('#use', { hasText: 'Stack block 3' }).waitFor()
  await tap(b, '#friends', '[data-group=train]')
  await groupAction(a, 'train')
  await tap(a, '#use')
  await b.waitForFunction(() => window.frame.players.find((p) => p.id === 2).toys?.speed === 2)
  await tap(a, '#friends', '#inviteMore', '[data-player="3"] [data-invite=playdate]')
  await accept(c)
  await partySize(b, 3)
  await tap(c, '#friends', '[data-group=party]')
  await groupAction(a, 'party')
  await guest(a, 3).waitFor()
  await tap(c, '#friends', '#leaveParty')
  await partySize(a, 2)
  await tap(a, '#friends', '#leaveParty')
  await partySize(b, 0)
  await guest(a, 2).waitFor({ state: 'detached' })
  console.log(
    'Private invitation, Finnish guest, shared block stack and train, three-player dance and guest departure passed',
  )

  await invite(b, 1, 'sleepover')
  await accept(a)
  await partySize(b, 2)
  await tap(b, '#friends', '[data-group=lightsOut]')
  await groupAction(a, 'sleep')
  await guest(a, 2).waitFor()
  const restored = a.waitForEvent('websocket', (ws) => ws.url().includes('/api/resume/'))
  await a.evaluate(() => window.villageSocket.close(4003, 'App switch'))
  await restored
  await a.waitForFunction(
    () =>
      window.villageSocket.readyState === 1 &&
      !document.querySelector('#mode').classList.contains('reconnecting'),
  )
  await groupAction(a, 'sleep')
  await tap(a, '#use')
  await b.waitForFunction(
    () =>
      window.frame.players.find((p) => p.id === 1).activity === '' &&
      window.frame.players.find((p) => p.id === 2).activity === 'sleep',
  )
  await tap(b, '#friends', '#leaveParty')
  await partySize(a, 0)
  console.log('Sleepover, lights out, reconnecting in the same sleeping bag and independent waking passed')

  await tap(a, '#schoolDay', '#attend')
  await tap(b, '#schoolDay', '#attend')
  const badge = a.locator('#schoolPlayers [data-pupil="2"]')
  await badge.waitFor()
  assert.equal(await badge.innerText(), 'Peach')
  await b.locator('#schoolPlayers [data-pupil="1"]', { hasText: 'Butty 1' }).waitFor()
  await tap(a, '[data-subject="1"]')
  await badge.waitFor()
  await tap(b, '#classRun')
  await a.locator('#schoolPlayers button', { hasText: 'Join · Class tag' }).click()
  await a.locator('#classNames [data-pupil="2"]', { hasText: 'Peach' }).waitFor()
  await b.locator('#classNames [data-pupil="1"]', { hasText: 'Butty 1' }).waitFor()
  await tap(b, '#doorway')
  await b.waitForFunction(() => !window.frame.players.find((p) => p.id === 2).classroom)
  await tap(b, '#doorway')
  await a.waitForFunction(() => !window.frame.pupils?.length)
  assert.equal(await a.locator('#classNames [data-pupil="2"]:visible').count(), 0)
  await tap(a, '#use')
  await a.waitForSelector('#lessons')
  assert.equal(await a.locator('#schoolPlayers [data-pupil]').count(), 0)
  await tap(a, '#close')
  assert.deepEqual(errors, [])
  for (const p of [a, b, c]) await tap(p, '#menu', '#exit')
  console.log(
    'Live classroom portraits, joining a classmate from a lesson, name tags and leaving school passed',
  )
} finally {
  await browser.close()
}
