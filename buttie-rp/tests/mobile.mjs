import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright'
import { watchSockets } from './continuity.mjs'
import { isolateAnalytics } from './isolateAnalytics.mjs'

const url = process.env.GAME_URL || 'http://127.0.0.1:5173/'
const browser =
  process.env.BROWSER === 'webkit'
    ? await webkit.launch()
    : await chromium.launch({
        channel: process.env.CHROME_CHANNEL,
        args: ['--enable-unsafe-swiftshader'],
      })
try {
  const host = await browser.newPage({
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
  })
  const guest = await browser.newPage({ viewport: { width: 960, height: 620 } })
  await watchSockets(host)
  await Promise.all([isolateAnalytics(host), isolateAnalytics(guest)])
  await Promise.all([host.goto(url), guest.goto(url)])
  await host.tap('#private')
  await host.tap('#create')
  await host.tap('#skip')
  const room = await host.textContent('#code')
  const code = room.split(' ')[1]
  assert.match(code, /^[A-Z2-9]{6}$/)
  await host.tap('#code')
  await host.tap('#doorway')
  await host.locator('#use', { hasText: 'Enter home' }).waitFor()

  // Force the phone to unload its game document. A friend can join even
  // while the only player has no socket, using the code copied above.
  await host.goto('about:blank')
  const away = Date.now()
  await guest.click('#private')
  await guest.fill('input', code)
  await guest.click('form button')
  await guest.click('#skip')
  const together = (page) => page.locator('#mode', { hasText: 'Private Server · 2 online' }).waitFor()
  await together(guest)
  await guest.locator('#doorway', { hasText: 'Butty 2' }).waitFor()
  await guest.evaluate(() => {
    const mode = document.querySelector('#mode')
    window.lostHost = false
    new MutationObserver(() => {
      if (!mode.textContent.includes('2 online')) window.lostHost = true
    }).observe(mode, { childList: true })
  })
  await host.waitForTimeout(Math.max(0, 25000 - (Date.now() - away)))
  await host.goto(url)
  await together(host)
  assert.equal(await host.textContent('#code'), room)
  assert.equal(await host.locator('#titles').isHidden(), true)
  await host.locator('#doorway', { hasText: 'Butty 1' }).waitFor()
  await host.locator('#use', { hasText: 'Enter home' }).tap()
  await host.locator('#doorway', { hasText: 'Go outside' }).waitFor()

  // Also cover a page retained by the OS whose socket was closed while away.
  await host.evaluate(() => {
    window.dispatchEvent(new PageTransitionEvent('pagehide'))
    window.villageSocket.close(4003, 'App switch')
  })
  await host.locator('#mode', { hasText: 'Reconnecting' }).waitFor()
  await host.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow')))
  await together(host)
  assert.equal(await host.textContent('#code'), room)
  await host.locator('#doorway', { hasText: 'Go outside' }).tap()
  await host.locator('#use', { hasText: 'Enter home' }).waitFor()
  assert.equal(await guest.evaluate(() => window.lostHost), false)

  await host.tap('#menu')
  await host.tap('#exit')
  await guest.locator('#mode', { hasText: '1 online' }).waitFor({ timeout: 3000 })
  await host.reload()
  await host.waitForSelector('#private')
  assert.equal(await host.locator('dialog').isHidden(), true)
  await guest.click('#menu')
  await guest.click('#exit')
  console.log(
    'Mobile host restored after an invite, page unload and socket loss. Explicit leave freed the slot.',
  )
} finally {
  await browser.close()
}
