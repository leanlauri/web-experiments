import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { chromium } from 'playwright'
import { unstable_startWorker } from 'wrangler'
import { uuid } from '../src/metrics.js'

// Exercise the real relay and SQLite objects locally, including a collector
// that writes successfully but loses its response. Never use a project key.
const key = crypto.randomUUID()
const submissions = []
let fail = false
const receiver = createServer(async (req, res) => {
  let data = ''
  for await (const chunk of req) data += chunk
  submissions.push({
    path: req.url, bearer: req.headers.authorization, country: req.headers['x-usageanalytics-country'],
    ...JSON.parse(data),
  })
  res.writeHead(fail ? 503 : 200, { 'Content-Type': 'application/json' })
  res.end('{}')
})
receiver.listen(0, '127.0.0.1')
await once(receiver, 'listening')
let worker, browser
try {
  worker = await unstable_startWorker({
    config: 'wrangler.jsonc',
    bindings: {
      USAGE_ANALYTICS_KEY: { type: 'secret_text', value: key },
      USAGE_ANALYTICS_ORIGIN: { type: 'plain_text', value: 'http://127.0.0.1:' + receiver.address().port },
    },
    dev: {
      persist: false,
      watch: false,
      inspector: false,
      logLevel: 'error',
      server: { hostname: '127.0.0.1', port: 0 },
    },
  })
  const { origin } = await worker.url
  const url = origin + '/buttie-rp/'
  const post = (path, data, headers = {}, cf) =>
    worker.fetch(url + 'api/analytics/' + path, {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(data),
      cf,
    })
  const install = crypto.randomUUID()
  assert.equal((await post('session', { install }, { Origin: 'https://another.example' })).status, 403)
  assert.equal((await post('session', { install }, { 'Sec-Fetch-Site': 'cross-site' })).status, 403)
  assert.equal((await post('session', { install: 'Player name' })).status, 400)
  assert.equal((await post('session', { install: 'x'.repeat(9000) })).status, 400)
  const { session } = await (await post('session', { install })).json()
  assert.match(session, uuid)
  const sample = { mode: 'local', level: 'playroom', mini: 'blocks', durationMs: 400, visit: true }
  const batch = {
    session,
    sequence: 1,
    samples: [sample, { ...sample, mini: 'train', visit: false }, { action: 'fart' }],
  }
  assert.equal((await post('activity', { ...batch, session: crypto.randomUUID() })).status, 401)
  for (const s of [
    { ...sample, mini: 'constructor' },
    { ...sample, level: 'private name' },
    { ...sample, durationMs: -1 },
    { ...sample, code: 'ABCDEF' },
    { action: 'sensitive text' },
    { action: 'hat', name: 'Private name' },
  ]) {
    assert.equal((await post('activity', { ...batch, samples: [s] })).status, 400)
  }
  assert.equal((await post('activity', { ...batch, sequence: 2 })).status, 409)
  assert.equal(
    (await post('activity', { ...batch, samples: [{ ...sample, durationMs: 30000 }] })).status,
    409,
  )
  assert.equal(submissions.length, 0)
  fail = true
  assert.equal((await post('activity', batch, { 'X-UsageAnalytics-Country': 'US' }, { country: 'FI' })).status, 502)
  fail = false
  assert.equal((await post('activity', batch, {}, { country: 'SE' })).status, 200)
  assert.equal((await post('activity', batch)).status, 200)
  assert.equal(submissions.length, 2)
  assert.deepEqual(submissions[0], submissions[1])
  const first = submissions[0]
  assert.equal(first.path, '/api/v1/projects/buttie-rp/events')
  assert.equal(first.bearer, 'Bearer ' + key)
  assert.equal(first.country, 'FI')
  assert.equal(first.projectVisitorId, install)
  for (const event of first.events) assert.match(event.id, uuid)
  assert.deepEqual(
    first.events.map(({ id, ...event }) => event),
    [
      { kind: 'area_visit', name: 'Playroom' },
      { kind: 'action', name: 'Fart' },
      { kind: 'play_time', durationMs: 800 },
      { kind: 'feature_time', name: 'Game type: Local Practise', durationMs: 800 },
      { kind: 'feature_time', name: 'Level: Playroom', durationMs: 800 },
      { kind: 'feature_time', name: 'Mini-game: Building blocks', durationMs: 400 },
      { kind: 'feature_time', name: 'Mini-game: Train', durationMs: 400 },
    ],
  )
  assert.equal(
    (await post('activity', { ...batch, sequence: 2, samples: Array(20).fill(sample) })).status,
    200,
  )
  assert.deepEqual(
    submissions.slice(2).map((s) => s.events.length),
    [20, 4],
  )
  submissions.length = 0
  console.log('Relay validation, time limits, retry IDs, deduplication and 20-event chunks passed')

  browser = await chromium.launch({
    channel: process.env.CHROME_CHANNEL,
    args: ['--enable-unsafe-swiftshader'],
  })
  const page = await browser.newPage()
  const errors = []
  page.setDefaultTimeout(12000)
  page.on('pageerror', (err) => errors.push(err.message))
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'getGamepads', { value: () => [] })
    localStorage.setItem('buttie-name', 'Secret name')
  })
  await page.goto(url)
  const click = async (...selectors) => {
    for (const selector of selectors) await page.click(selector)
  }
  const flushed = () => page.waitForResponse((r) => r.url().endsWith('/analytics/activity') && r.ok())
  const events = () => submissions.flatMap((s) => s.events)
  for (const mode of ['local', 'private', 'quick']) {
    const opening = page.waitForResponse((r) => r.url().endsWith('/analytics/session') && r.ok())
    await click('#' + mode)
    if (mode === 'private') await click('#create')
    await page.waitForSelector('#titles')
    const before = submissions.length
    await click('#skip')
    await opening
    await click('[data-action=stink]')
    await page.locator('#stinkTitle', { hasText: 'Stinky!' }).waitFor()
    let sent = flushed()
    await click('#schoolDay')
    await sent
    assert.ok(submissions.length > before)
    assert.ok(
      submissions
        .slice(before)
        .flatMap((s) => s.events)
        .some((e) => e.name === 'Stink'),
    )
    await click('#learn', '#art', '#stampArt')
    await page.locator('#register', { hasText: 'Present' }).waitFor()
    sent = flushed()
    await click('#close', '#menu')
    await sent
    await click('#exit', '#skip')
    await page.reload()
  }
  for (const name of [
    'Game type: Local Practise',
    'Game type: Quick Play',
    'Game type: Private Server',
    'Level: Village',
    'Level: Remote learning',
    'Mini-game: Art',
  ])
    assert.ok(
      events().some((e) => e.name === name),
      name,
    )
  assert.equal(new Set(submissions.map((s) => s.projectVisitorId)).size, 1)
  assert.ok(!JSON.stringify(submissions).includes('Secret name'))
  assert.deepEqual(errors, [])
  console.log('All three browser modes, actions, lesson time and stable project identity passed')
} finally {
  await browser?.close()
  await worker?.dispose()
  receiver.close()
}
