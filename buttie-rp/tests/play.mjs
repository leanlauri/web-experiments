import { slowVoices, watchSockets, interrupt, checkIdle } from './continuity.mjs'
import { isolateAnalytics } from './isolateAnalytics.mjs'
import { cycle } from '../src/daylight.js'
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
  // Keep physical controllers from moving the keyboard player during the test.
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [] }),
  )
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.text().includes('Shader Error')) errors.push(message.text())
  })
  await watchSockets(page)
  await isolateAnalytics(page)
  await page.goto(url)
  return page
}
async function leave(page) {
  await page.click('#menu')
  await page.click('#exit')
  await page.waitForSelector('#titles.signed[data-scene=ending]')
  assert.equal(await page.textContent('#credit'), 'a game by Olivia Auronen')
  await page.click('#skip')
  await page.waitForSelector('#local')
}
async function online(page, count) {
  await page.locator('#mode', { hasText: count + ' online' }).waitFor()
}
// A public village may already have residents. Use the assigned slots and snapshots
// to check matchmaking without assuming the two test players have it to themselves.
async function joinQuick(page) {
  const connection = page
    .waitForEvent('websocket', (socket) => socket.url().endsWith('/api/quick'))
    .then(async (socket) => {
      const { payload } = await socket.waitForEvent('framereceived', ({ payload }) => JSON.parse(payload).id)
      const { id, ticket } = JSON.parse(payload)
      assert.ok(ticket, 'Quick Play must offer automatic recovery in every active village')
      return { socket, id }
    })
  await page.click('#quick')
  await page.click('#skip')
  await page.locator('#mode', { hasText: /Quick Play · [1-8] online/ }).waitFor()
  return connection
}
async function enterHouse(page, id) {
  await page.locator('#doorway', { hasText: 'Butty ' + id + ' · My door' }).click()
  await page.locator('#use', { hasText: 'Enter home' }).waitFor()
  await page.locator('.plaque.mine', { hasText: 'Butty ' + id }).waitFor()
  await page.click('#use')
  await page.locator('#doorway', { hasText: 'Go outside' }).waitFor()
  assert.equal(await page.locator('.plaque:visible').count(), 0)
}
async function eatTaco(page) {
  await page.keyboard.down('d')
  await page.locator('#use', { hasText: 'Choose food' }).waitFor()
  await page.keyboard.up('d')
  await page.keyboard.press('r')
  await page.click('[data-food=taco]')
  await page.locator('#tip', { hasText: 'Crunch!' }).waitFor()
}
try {
  const idleResult = checkIdle(url).catch((error) => error)
  const local = await open()
  await playWithController(local)
  await local.close()
  const a = await open()
  await a.click('#closet')
  await a.waitForFunction(() => document.querySelector('#outfit')?.width > 300)
  await a.waitForSelector('[data-character="Main Character"][aria-pressed=true]')
  for (const name of ['Butko', 'Zip', 'Snorlax', 'Ferrandina', 'William']) {
    await a.click('[data-character="' + name + '"]')
    await a.waitForSelector('[data-character="' + name + '"][aria-pressed=true]')
  }
  await a.click('#rename')
  await a.fill('#nickname', 'Misty Moon')
  await a.click('button[type=submit]')
  await a.click('#wardrobe')
  await a.click('[data-hat="Party hat"]')
  await a.click('[data-accessory=Daisy]')
  await a.click('#done')
  await slowVoices(a)
  await a.reload()
  await a.click('#local')
  await a.waitForSelector('#titles[data-scene=opening]')
  assert.equal(await a.locator('#hud').isHidden(), true)
  await a.waitForSelector('#titles[data-scene=school]')
  const dialogue = [
    ['Butty', "Where's my owner and when are they going to come?"],
    ['Butty & Butko', "We're alive. We're free to do what we want."],
  ]
  for (const [speaker, words] of dialogue) {
    await a.locator('#speech', { hasText: words }).waitFor()
    assert.equal(await a.textContent('#speaker'), speaker)
    assert.equal(await a.textContent('#words'), words)
    assert.ok(await a.locator('#hud').isHidden())
    await a.keyboard.press('g')
  }
  await a.waitForSelector('#titles.signed')
  assert.deepEqual(
    await a.evaluate(() => window.lines),
    dialogue.map(([, text]) => [text, text]),
  )
  console.log('Both slow voices finished before their captions changed')
  assert.equal(await a.textContent('#credit'), 'a game by Olivia Auronen')
  await a.waitForSelector('#titles', { state: 'hidden' })
  await a.waitForSelector('#world[aria-label="Playing as William"]')
  await a.waitForSelector('[data-action=hat][aria-pressed=true]')
  await a.locator('#doorway', { hasText: 'Misty Moon · 1' }).waitFor()
  await a.click('#menu')
  await a.click('#changeName')
  await a.click('#defaultName')
  await a.locator('#doorway', { hasText: 'Butty 1' }).waitFor()
  await a.keyboard.down('w')
  await a.evaluate(async () => {
    for (let i = 0; i < 12; i++) await new Promise((resolve) => requestAnimationFrame(resolve))
  })
  await a.keyboard.up('w')
  assert.equal(await a.locator('#bar').evaluate((el) => el.style.width), '0%')
  await a.click('[data-action=stink]')
  await a.waitForFunction(() => document.querySelector('#bar').style.width === '100%')
  await a.keyboard.press('p')
  await a.locator('#tip', { hasText: 'Plop' }).waitFor()
  assert.equal(await a.locator('#bar').evaluate((el) => el.style.width), '100%')
  await a.click('[data-action=fart]')
  await a.locator('#tip', { hasText: 'Toot' }).waitFor()
  await a.keyboard.press('t')
  await a.click('[data-trail="2"]')
  await a.waitForSelector('#trailMap')
  await a.keyboard.down('w')
  await a.locator('#place', { hasText: 'Mushroom Grove' }).waitFor()
  await a.keyboard.up('w')
  await a.click('#use')
  await a.click('[data-forest=bounce]')
  await a.locator('#tip', { hasText: 'Boing!' }).waitFor()
  await a.click('#use')
  await a.click('#more')
  await a.click('[data-forest=butterflies]')
  await a.locator('#tip', { hasText: 'dancing with us' }).waitFor()
  await a.click('#trail')
  await a.waitForSelector('#trailMap', { state: 'hidden' })
  await a.keyboard.press('h')
  await a.waitForSelector('[data-action=hat][aria-pressed=false]')
  await enterHouse(a, 1)
  await a.click('#playroom')
  await a.locator('#use', { hasText: 'Meet Butko' }).click()
  await a.click('[data-twin=hello]')
  await a.locator('#tip', { hasText: 'Hi, Butty 1!' }).waitFor()
  await a.click('#use')
  await a.click('[data-twin=catch]')
  await a.locator('#use', { hasText: 'Pass back · 0' }).click()
  await a.locator('#use', { hasText: 'Pass back · 1' }).waitFor()
  await a.keyboard.down('d')
  await a.locator('#use', { hasText: 'Meet Butko' }).waitFor()
  await a.keyboard.up('d')
  await a.click('#use')
  await a.click('[data-twin=quiet]')
  await a.locator('#use', { hasText: 'Get up' }).click()
  await a.locator('#use', { hasText: 'Meet Butko' }).click()
  await a.click('[data-twin=think]')
  await a.waitForFunction(
    () => document.querySelectorAll('.thought[data-idea=butterfly]:not([hidden])').length === 2,
  )
  for (const label of ['Make a paper butterfly', 'Fold the wings', 'Add spots', 'Hang it up']) {
    await a.locator('#use', { hasText: label }).click()
    await a.waitForTimeout(280)
  }
  await a.locator('#tip', { hasText: 'Up on our wall' }).waitFor()
  const pickToy = async (name) => {
    await a.click('#toys')
    await a.click('[data-play=' + name + ']')
  }
  await pickToy('cupboard')
  await a.click('[data-play=book][data-choice="1"]')
  await a.locator('#tip', { hasText: 'moon in the pond' }).waitFor()
  await a.locator('#use', { hasText: 'Turn the page' }).click()
  await a.locator('#tip', { hasText: 'Both moons' }).waitFor()
  await pickToy('cupboard')
  await a.click('[data-play=box][data-choice="1"]')
  await a.locator('#use', { hasText: 'Make a star wand' }).click()
  await a.locator('#use', { hasText: 'Glue on a star' }).waitFor()
  await pickToy('blocks')
  await a.locator('#use', { hasText: 'Stack block 1' }).click()
  await a.locator('#use', { hasText: 'Stack block 2' }).waitFor()
  await pickToy('train')
  await a.locator('#use', { hasText: 'Go faster' }).click()
  await a.locator('#use', { hasText: 'Stop train' }).waitFor()
  await pickToy('tent')
  await a.locator('#use', { hasText: 'Leave tent' }).click()
  await a.locator('#use', { hasText: 'Go in the tent' }).waitFor()
  console.log('Matching thoughts, crafts, cupboard books and boxes, blocks, train and tent passed')
  await a.click('#playroom')
  await a.locator('#playroom', { hasText: 'Playroom' }).waitFor()
  await a.keyboard.down('s')
  await a.locator('#use', { hasText: 'Go outside' }).waitFor()
  await a.keyboard.up('s')
  await eatTaco(a)
  await a.waitForSelector('#skipSchool')
  await a.keyboard.press('Escape')
  for (const [snack, message] of [
    ['pancakes', 'Mmm'],
    ['berry', 'Sweet strawberry'],
    ['cupcake', 'Sprinkles'],
  ]) {
    await a.locator('#use', { hasText: 'Choose food' }).click()
    await a.click('[data-food=' + snack + ']')
    await a.locator('#tip', { hasText: message }).waitFor()
  }
  console.log('Saved nickname, default reset, playroom, greeting, catch and quiet time passed')
  assert.equal(await a.locator('#bar').evaluate((el) => el.style.width), '45%')
  await a.click('#menu')
  await a.click('#changeCharacter')
  await a.click('[data-character=Ferrandina]')
  await a.click('#done')
  await a.waitForSelector('#world[aria-label="Playing as Ferrandina"]')
  await a.locator('#doorway', { hasText: 'Butty 1 · Go outside' }).waitFor()
  await a.click('#doorway')
  await a.locator('#use', { hasText: 'Enter home' }).waitFor()
  await leave(a)
  const idleError = await idleResult
  if (idleError) throw idleError
  console.log('Local movement, actions and saved outfit passed')
  const b = await open()
  await a.click('#private')
  const hostSocket = a.waitForEvent('websocket', (socket) => socket.url().endsWith('/api/create'))
  await a.click('#create')
  await a.click('#skip')
  await online(a, 1)
  const code = (await a.textContent('#code')).split(' ')[1]
  assert.match(code, /^[A-Z2-9]{6}$/)
  await a.locator('#schoolDay', { hasText: 'Monday · School time' }).click()
  await a.click('#learn')
  await a.locator('#heading', { hasText: 'Remote learning' }).waitFor()
  await a.click('[data-subject="0"]')
  await a.click('[data-answer="0"]')
  await a.locator('#register', { hasText: 'Present' }).waitFor()
  await a.click('#close')
  await a.locator('#doorway', { hasText: 'Go outside' }).click()
  await a.locator('#use', { hasText: 'Enter home' }).waitFor()
  await a.keyboard.down('s')
  await a.locator('#doorway', { hasText: 'Butty 1 · My door' }).waitFor()
  await a.keyboard.up('s')
  await joinWithController(b, code)
  await b.click('#skip')
  await Promise.all([online(a, 2), online(b, 2)])
  const heard = (await hostSocket).waitForEvent('framereceived', ({ payload }) =>
    JSON.parse(payload).events?.some((e) => e.id === 2 && e.action === 'fart'),
  )
  await fartWithController(b)
  await heard
  const changed = (await hostSocket).waitForEvent('framereceived', ({ payload }) =>
    JSON.parse(payload).players?.some(
      (p) =>
        p.id === 2 &&
        p.character === 'Zip' &&
        p.hat &&
        p.hatStyle === 'Crown' &&
        p.accessory === 'Glasses' &&
        p.displayName === 'Sprout' &&
        p.stink === 100,
    ),
  )
  await b.keyboard.press('c')
  await b.click('[data-character=Zip]')
  await b.click('#rename')
  await b.fill('#nickname', 'Sprout')
  await b.click('button[type=submit]')
  await b.click('#wardrobe')
  await b.click('[data-hat=Crown]')
  await b.click('[data-accessory=Glasses]')
  await b.click('#done')
  await b.waitForSelector('#world[aria-label="Playing as Zip"]')
  await b.keyboard.press('g')
  await changed
  await b.keyboard.press('p')
  await b.locator('#tip', { hasText: 'Plop' }).waitFor()
  assert.equal(await b.locator('#bar').evaluate((el) => el.style.width), '100%')
  const seenWalking = (await hostSocket).waitForEvent('framereceived', ({ payload }) =>
    JSON.parse(payload).players?.some(
      (p) =>
        p.id === 2 &&
        p.stink === 100 &&
        Math.hypot(p.x, p.z) > 25 &&
        p.twin &&
        Math.hypot(p.x - p.twin.x, p.z - p.twin.z) < 3,
    ),
  )
  await b.click('#trail')
  await b.click('[data-trail="1"]')
  await b.waitForSelector('#trailMap')
  await b.keyboard.down('w')
  await seenWalking
  await b.locator('#place', { hasText: 'Picnic Meadow' }).waitFor()
  await b.keyboard.up('w')
  const seenPicnic = (await hostSocket).waitForEvent('framereceived', ({ payload }) =>
    JSON.parse(payload).players?.some((p) => p.id === 2 && p.outing?.kind === 'apples' && p.stink === 100),
  )
  await b.click('#use')
  await b.click('[data-forest=apples]')
  await seenPicnic
  await b.locator('#tip', { hasText: 'An apple each' }).waitFor()
  await b.keyboard.press('t')
  await b.waitForSelector('#trailMap', { state: 'hidden' })
  console.log('Second player walked to the meadow with unchanged stink and returned to the village')
  console.log('Online name, character, hat, accessory and manual Stink reached the other player')
  await b.click('#trail')
  await b.click('[data-trail="4"]')
  await b.waitForSelector('#trailMap')
  await b.keyboard.down('w')
  const schoolDoor = b.locator('#use', { hasText: 'Enter Forest School' })
  await schoolDoor.waitFor()
  await b.keyboard.up('w')
  await b.keyboard.press('r')
  await b.click('[data-subject="0"]')
  await b.click('[data-answer="0"]')
  await b.locator('#hint', { hasText: 'Count the red apples' }).waitFor()
  assert.match(await b.textContent('#heading'), /1 of 3/)
  await b.click('[data-answer="1"]')
  await b.keyboard.press('Escape')
  await schoolDoor.click()
  await b.click('[data-subject="0"]')
  assert.match(await b.textContent('#heading'), /2 of 3/)
  for (const [i, answers] of [
    [0, [0, 2]],
    [1, [1, 0, 2]],
    [2, [1, 2, 0]],
  ]) {
    if (i > 0) await b.click('[data-subject="' + i + '"]')
    for (const n of answers) await b.click('[data-answer="' + n + '"]')
    await b.locator('.award strong', { hasText: 'A+' }).waitFor()
    await b.click('#continue')
    if (i < 2) assert.equal(await b.locator('#diploma').count(), 0)
  }
  await b.locator('#certificate', { hasText: 'Sprout & Butko' }).waitFor()
  await b.click('#dismiss')
  await schoolDoor.click()
  assert.equal(await b.locator('.grade').count(), 3)
  await b.click('#replay')
  console.log('Shared picnic, schoolwork, hints, saved A+ grades and certificate passed')
  await b.locator('#speech', { hasText: "Where's my owner and when are they going to come?" }).waitFor()
  await b.keyboard.down('s')
  await online(a, 2)
  await a.keyboard.press('f')
  await a.locator('#tip', { hasText: 'Toot' }).waitFor()
  await b.locator('#speech', { hasText: "We're alive." }).waitFor()
  await b.keyboard.up('s')
  await b.keyboard.press('Escape')
  await schoolDoor.waitFor()
  await b.click('#trail')
  await b.waitForSelector('#trailMap', { state: 'hidden' })
  console.log('Forest School replay locked movement while the other player kept playing')
  await b.click('#menu')
  await b.click('#changeName')
  await b.click('#defaultName')
  await Promise.all([enterHouse(a, 1), enterHouse(b, 2)])
  await a.click('#playroom')
  await a.locator('#use', { hasText: 'Meet Butko' }).click()
  await a.click('[data-twin=quiet]')
  await a.locator('#use', { hasText: 'Get up' }).waitFor()
  await pickToy('train')
  await a.locator('#use', { hasText: 'Go faster' }).click()
  await a.locator('#use', { hasText: 'Stop train' }).waitFor()
  await eatTaco(b)
  const restored = await interrupt(b, 2)
  assert.ok(restored.inside)
  assert.equal(restored.stink, 100)
  assert.equal(restored.character, 'Zip')
  assert.equal((await b.textContent('#code')).split(' ')[1], code)
  await online(b, 2)
  // The train hides the online count. Check that the playroom is still active.
  await a.locator('#use', { hasText: 'Stop train' }).waitFor()
  console.log('Automatic private room recovery preserved the player and cottage')
  assert.equal(await a.locator('#bar').evaluate((el) => el.style.width), '0%')
  assert.equal(await b.locator('#bar').evaluate((el) => el.style.width), '100%')
  await a.click('#doorway')
  await a.locator('#use', { hasText: 'Enter home' }).waitFor()
  await online(a, 2)
  await b.locator('#doorway', { hasText: 'Go outside' }).waitFor()
  console.log('Separate Butty houses, kitchen tacos and return to the same village passed')
  await leave(b)
  await online(a, 1)
  await b.click('#private')
  await b.fill('input', code.toLowerCase())
  await b.click('form button')
  await b.click('#skip')
  await Promise.all([online(a, 2), online(b, 2)])
  // Deliberately leaving gave this visitor a new register. Wait for the
  // new position and check in again before the overnight forest walk.
  await b.locator('#doorway', { hasText: 'My door' }).waitFor()
  await b.click('#schoolDay')
  await b.click('#learn')
  await b.click('#art')
  await b.click('#stampArt')
  await b.locator('#register', { hasText: 'Present' }).waitFor()
  await b.click('#close')
  await b.locator('#doorway', { hasText: 'Go outside' }).click()
  await b.locator('#use', { hasText: 'Enter home' }).waitFor()
  await b.locator('#schoolDay', { hasText: 'Present' }).waitFor()
  console.log('Both players marked present before the overnight walk')
  // Wait on the real worker clock so the two clients exercise the same sunset and dawn.
  await a.waitForFunction(
    () => {
      const clock = document.querySelector('#clock.night')
      return clock && Number(clock.textContent.match(/\d+/)[0]) >= 15
    },
    null,
    { timeout: (cycle + 15) * 1000 },
  )
  await b.waitForSelector('#clock.night')
  await a.locator('#use', { hasText: 'Enter home' }).click()
  await a.locator('#use', { hasText: 'Sleep until morning' }).click()
  await a.locator('#use', { hasText: 'Wake up' }).waitFor()
  await a.keyboard.press('r')
  await a.locator('#use', { hasText: 'Sleep until morning' }).waitFor()
  await a.keyboard.press('r')
  await a.locator('#use', { hasText: 'Wake up' }).waitFor()
  await b.click('#trail')
  await b.click('[data-trail="3"]')
  await b.waitForSelector('#trailMap')
  await b.keyboard.down('w')
  await b.locator('#place', { hasText: 'Blossom Glade' }).waitFor()
  await b.keyboard.up('w')
  await b.click('#use')
  await b.click('[data-forest=swing]')
  await b.locator('#tip', { hasText: 'hop off' }).waitFor()
  await a.locator('#use', { hasText: 'Wake up' }).waitFor()
  await a.locator('#use', { hasText: 'Take a nap' }).waitFor({ timeout: 50000 })
  await b.waitForSelector('#clock:not(.night)')
  await a.locator('#schoolDay', { hasText: 'Tuesday · School time' }).waitFor()
  await online(a, 2)
  console.log('Nighttime sleep, early wake-up, shared dawn and an uninterrupted forest walk passed')
  await leave(b)
  await online(a, 1)
  const first = await joinQuick(b)
  assert.equal(await a.textContent('#mode'), 'Private Server · 1 online')
  await leave(a)
  const full = (await b.textContent('#mode')) === 'Quick Play · 8 online'
  const second = await joinQuick(a)
  if (!full) {
    assert.notEqual(first.id, second.id)
    await first.socket.waitForEvent('framereceived', ({ payload }) =>
      JSON.parse(payload).players?.some((p) => p.id === second.id && p.character === 'Ferrandina'),
    )
    await second.socket.waitForEvent('framereceived', ({ payload }) =>
      JSON.parse(payload).players?.some((p) => p.id === first.id && p.character === 'Zip'),
    )
  }
  const publicPlayer = await interrupt(b, first.id)
  assert.equal(publicPlayer.character, 'Zip')
  console.log('Private rooms, isolation and automatic Quick Play recovery passed')
  await Promise.all([leave(a), leave(b)])
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
