import { chromium } from 'playwright'
import assert from 'node:assert/strict'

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
try {
  const a = await open()
  await a.click('#closet')
  await a.waitForFunction(() => document.querySelector('#outfit')?.width > 300)
  await a.click('#toggle')
  await a.click('#done')
  await a.click('#local')
  await a.waitForSelector('[data-action=hat][aria-pressed=true]')
  await a.keyboard.down('w')
  await a.waitForFunction(() => parseFloat(document.querySelector('#bar').style.width) > 28)
  await a.keyboard.up('w')
  await a.keyboard.press('p')
  await a.waitForFunction(() => document.querySelector('#bar').style.width === '0%')
  await a.click('[data-action=fart]')
  await a.locator('#tip', { hasText: 'Toot' }).waitFor()
  await a.keyboard.press('h')
  await a.waitForSelector('[data-action=hat][aria-pressed=false]')
  await leave(a)
  console.log('Local movement, actions and saved outfit passed')
  const b = await open()
  await a.click('#private')
  const hostSocket = a.waitForEvent('websocket', (socket) => socket.url().endsWith('/api/create'))
  await a.click('#create')
  await online(a, 1)
  const code = (await a.textContent('#code')).split(' ')[1]
  assert.match(code, /^[A-Z2-9]{6}$/)
  await b.click('#private')
  await b.fill('input', code.toLowerCase())
  await b.click('form button')
  await Promise.all([online(a, 2), online(b, 2)])
  const heard = (await hostSocket).waitForEvent('framereceived', ({ payload }) =>
    JSON.parse(payload).events?.some((e) => e.id === 2 && e.action === 'fart'),
  )
  await b.keyboard.press('f')
  await b.locator('#tip', { hasText: 'Toot' }).waitFor()
  await heard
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
