import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { playWithController, joinWithController, fartWithController } from './controller.mjs'

const url = process.env.GAME_URL || 'http://127.0.0.1:5173/'
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL,
  args: ['--enable-unsafe-swiftshader'],
})
const errors = []
async function open() {
  const page = await browser.newPage({ viewport: { width: 960, height: 620 } })
  page.setDefaultTimeout(15000)
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.text().includes('Shader Error')) errors.push(message.text())
  })
  await page.goto(url)
  return page
}
async function leave(page) {
  await page.click('#menu')
  await page.click('#exit')
  await page.waitForSelector('#local')
}
async function online(page, count) {
  await page.locator('#mode', { hasText: count + ' online' }).waitFor()
}
async function enterHouse(page, id) {
  await page.locator('#doorway', { hasText: 'Buddy ' + id + ' · My door' }).click()
  await page.locator('#use', { hasText: 'Enter home' }).waitFor()
  await page.locator('.plaque.mine', { hasText: 'Buddy ' + id }).waitFor()
  await page.click('#use')
  await page.locator('#doorway', { hasText: 'Go outside' }).waitFor()
  assert.equal(await page.locator('.plaque:visible').count(), 0)
}
async function eatTaco(page) {
  await page.keyboard.down('d')
  await page.locator('#use', { hasText: 'Eat a taco' }).waitFor()
  await page.keyboard.up('d')
  await page.keyboard.press('r')
  await page.locator('#tip', { hasText: 'Crunch!' }).waitFor()
}
try {
  const local = await open()
  await playWithController(local)
  await local.close()
  const a = await open()
  await a.click('#closet')
  await a.waitForFunction(() => document.querySelector('#outfit')?.width > 300)
  await a.waitForSelector('[data-character="Main Character"][aria-pressed=true]')
  for (const name of ['Butko', 'Zip', 'Snorlax', 'Ferendina', 'William']) {
    await a.click('[data-character="' + name + '"]')
    await a.waitForSelector('[data-character="' + name + '"][aria-pressed=true]')
  }
  await a.click('#toggle')
  await a.click('#done')
  await a.reload()
  await a.click('#local')
  await a.waitForSelector('#world[aria-label="Playing as William"]')
  await a.waitForSelector('[data-action=hat][aria-pressed=true]')
  await a.keyboard.down('w')
  await a.evaluate(async () => {
    for (let i = 0; i < 12; i++) await new Promise((resolve) => requestAnimationFrame(resolve))
  })
  await a.keyboard.up('w')
  assert.equal(await a.locator('#bar').evaluate((el) => el.style.width), '0%')
  await a.click('[data-action=stink]')
  await a.waitForFunction(() => document.querySelector('#bar').style.width === '100%')
  await a.keyboard.press('p')
  await a.waitForFunction(() => document.querySelector('#bar').style.width === '0%')
  await a.click('[data-action=fart]')
  await a.locator('#tip', { hasText: 'Toot' }).waitFor()
  await a.keyboard.press('h')
  await a.waitForSelector('[data-action=hat][aria-pressed=false]')
  await enterHouse(a, 1)
  await eatTaco(a)
  assert.equal(await a.locator('#bar').evaluate((el) => el.style.width), '0%')
  await a.click('#menu')
  await a.click('#changeCharacter')
  await a.click('[data-character=Ferendina]')
  await a.click('#done')
  await a.waitForSelector('#world[aria-label="Playing as Ferendina"]')
  await a.locator('#doorway', { hasText: 'Buddy 1 · Go outside' }).waitFor()
  await a.click('#doorway')
  await a.locator('#use', { hasText: 'Enter home' }).waitFor()
  await leave(a)
  console.log('Local movement, actions and saved outfit passed')
  const b = await open()
  await a.click('#private')
  const hostSocket = a.waitForEvent('websocket', (socket) => socket.url().endsWith('/api/create'))
  await a.click('#create')
  await online(a, 1)
  const code = (await a.textContent('#code')).split(' ')[1]
  assert.match(code, /^[A-Z2-9]{6}$/)
  await joinWithController(b, code)
  await Promise.all([online(a, 2), online(b, 2)])
  const heard = (await hostSocket).waitForEvent('framereceived', ({ payload }) =>
    JSON.parse(payload).events?.some((e) => e.id === 2 && e.action === 'fart'),
  )
  await fartWithController(b)
  await heard
  const changed = (await hostSocket).waitForEvent('framereceived', ({ payload }) =>
    JSON.parse(payload).players?.some((p) => p.id === 2 && p.character === 'Zip' && p.hat && p.stink === 100),
  )
  await b.keyboard.press('c')
  await b.click('[data-character=Zip]')
  await b.click('#done')
  await b.waitForSelector('#world[aria-label="Playing as Zip"]')
  await b.keyboard.press('g')
  await changed
  await b.keyboard.press('p')
  await b.waitForFunction(() => document.querySelector('#bar').style.width === '0%')
  console.log('Online character, hat and manual Stink reached the other player')
  await Promise.all([enterHouse(a, 1), enterHouse(b, 2)])
  await eatTaco(b)
  assert.equal(await a.locator('#bar').evaluate((el) => el.style.width), '0%')
  assert.equal(await b.locator('#bar').evaluate((el) => el.style.width), '0%')
  await a.click('#doorway')
  await a.locator('#use', { hasText: 'Enter home' }).waitFor()
  await online(a, 2)
  await b.locator('#doorway', { hasText: 'Go outside' }).waitFor()
  console.log('Separate Buddy houses, kitchen tacos and return to the same village passed')
  await leave(b)
  await online(a, 1)
  await b.click('#private')
  await b.fill('input', code.toLowerCase())
  await b.click('form button')
  await Promise.all([online(a, 2), online(b, 2)])
  await leave(b)
  await online(a, 1)
  await b.click('#quick')
  await online(b, 1)
  assert.equal(await a.textContent('#mode'), 'Private Match · 1 online')
  await leave(a)
  await a.click('#quick')
  await Promise.all([online(a, 2), online(b, 2)])
  console.log('Private rooms, disconnection, isolation and Quick Play passed')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
