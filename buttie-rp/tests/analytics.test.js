import { test } from 'node:test'
import assert from 'node:assert/strict'
import { playContext, maxSamples, sampleMs } from '../src/metrics.js'
import { createPlayAnalytics } from '../src/playAnalytics.js'
import { trails } from '../src/trails.js'
import { allStars } from '../src/travel.js'

const local = { mode: 'local', level: 'village', mini: 'free' }
function capture(onBatch = () => {}) {
  const calls = []
  let sessions = 0
  const tracker = createPlayAnalytics({
    identify: () => 'installation',
    async post(path, body) {
      calls.push({ path, body: structuredClone(body) })
      if (path === 'session') return { session: 'session-' + ++sessions }
      return onBatch(body)
    },
  })
  return { tracker, calls }
}

test('Play context only contains fixed game, area and activity categories for this player', () => {
  const game = { ready: true, local: true, code: 'SECRET' }
  const p = { displayName: 'Private name', x: 0, z: 0, activity: '' }
  assert.deepEqual(playContext(game, p), local)
  assert.equal(playContext({ ...game, ready: false }, p), null)
  assert.equal(playContext({ ...game, reconnecting: true }, p), null)
  for (const off of [{ sling: {} }, { classroom: { until: 3 } }, { activity: 'sleep' }])
    assert.equal(playContext(game, { ...p, ...off }), null)
  game.local = false
  assert.deepEqual(playContext(game, { ...p, inside: true, visit: 0 }), {
    mode: 'private',
    level: 'friend',
    mini: 'free',
  })
  assert.deepEqual(playContext(game, { ...p, playroom: true, activity: 'train' }), {
    mode: 'private',
    level: 'playroom',
    mini: 'train',
  })
  assert.deepEqual(playContext(game, { ...p, playroom: true }, 'art'), {
    mode: 'private',
    level: 'remote',
    mini: 'art',
  })
  game.code = ''
  assert.deepEqual(playContext(game, { ...p, classroom: { mode: 'tag' } }), {
    mode: 'quick',
    level: 'school',
    mini: 'tag',
  })
  assert.deepEqual(playContext(game, { ...p, ...trails[0], outing: { kind: 'ducks' } }), {
    mode: 'quick',
    level: 'trail0',
    mini: 'outing',
  })
  assert.deepEqual(playContext(game, { ...p, trip: 'Finland' }), {
    mode: 'quick',
    level: 'Finland',
    mini: 'holiday',
  })
  assert.deepEqual(playContext(game, { ...p, trip: 'Finland', stars: allStars }), {
    mode: 'quick',
    level: 'Finland',
    mini: 'free',
  })
  assert.deepEqual(playContext(game, { ...p, trip: 'Private name' }), {
    mode: 'quick',
    level: 'village',
    mini: 'free',
  })
  assert.deepEqual(playContext(game, p, 'Maths'), { mode: 'quick', level: 'school', mini: 'Maths' })
})

test('Menus and app switches stop the clock without creating another visit on resume', async () => {
  const { tracker: t, calls } = capture()
  t.tick(0, null)
  await t.flush()
  assert.deepEqual(calls, [])
  t.tick(300, local)
  await t.flush()
  t.action('stink')
  t.action('unrecognized')
  t.tick(800, null)
  await t.flush()
  t.action('fart')
  t.tick(50500, local)
  t.tick(50800, { ...local, level: 'playroom', mini: 'blocks' })
  t.stop(51500, true)
  await t.flush()
  assert.deepEqual(
    calls.map((c) => c.path),
    ['session', 'activity', 'activity'],
  )
  assert.deepEqual(calls[1].body, {
    session: 'session-1',
    sequence: 1,
    samples: [{ action: 'stink' }, { ...local, durationMs: 500, visit: true }],
  })
  assert.deepEqual(calls[2].body.samples, [
    { ...local, durationMs: 300, visit: false },
    { ...local, level: 'playroom', mini: 'blocks', durationMs: 700, visit: true },
  ])
})

test('A stalled frame counts at most one second, long intervals roll over, batches stay bounded', async () => {
  const { tracker: t, calls } = capture()
  t.tick(0, local)
  await t.flush()
  t.tick(60000, local)
  for (let i = 1000; i < sampleMs; i += 1000) t.tick(60000 + i, local)
  await t.flush()
  assert.equal(calls[1].body.samples[0].durationMs, sampleMs)
  for (let i = 0; i < maxSamples + 1; i++) t.action('hat')
  await t.flush()
  assert.deepEqual(
    calls.slice(2).map((c) => c.body.samples.length),
    [maxSamples, 1],
  )
})

test('A retry keeps its exact batch, new time waits, and an expired session is replaced', async () => {
  let fail = 502
  const { tracker: t, calls } = capture(() => {
    if (fail) throw Object.assign(new Error('Failed'), { status: fail })
  })
  t.tick(0, local)
  await t.flush()
  t.tick(200, local)
  await assert.rejects(t.flush())
  t.tick(550, local)
  fail = 0
  await t.flush()
  assert.deepEqual(calls[1], calls[2])
  assert.equal(calls[3].body.sequence, 2)
  assert.equal(calls[3].body.samples[0].durationMs, 350)
  fail = 401
  t.tick(850, local)
  await assert.rejects(t.flush())
  fail = 0
  t.tick(900, local)
  await t.flush()
  t.tick(1000, local)
  await t.flush()
  assert.equal(calls.at(-1).body.session, 'session-2')
  assert.equal(calls.at(-1).body.sequence, 1)
  assert.equal(calls.at(-1).body.samples[0].durationMs, 100)
})
