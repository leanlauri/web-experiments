import test from 'node:test'
import assert from 'node:assert/strict'
import worker from './pages.mjs'

const root = 'https://webexperiments.createdinformed.com/'

test('only public static requests reach the repository Pages site', async t => {
  const proxy = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url.href, 'https://leanlauri.github.io/web-experiments/ants/app.js?v=3')
    assert.equal(options.method, 'GET')
    assert.deepEqual([...options.headers], [['range', 'bytes=2-5']])
    return new Response('demo', { status: 206 })
  })
  const headers = { Range: 'bytes=2-5', Cookie: 'private', Authorization: 'private' }
  assert.equal((await worker.fetch(new Request(root + 'ants/app.js?v=3', { headers }))).status, 206)
  assert.equal((await worker.fetch(new Request(root, { method: 'POST' }))).status, 405)
  assert.equal(proxy.mock.callCount(), 1)
})

test('directory redirects stay on the custom domain', async t => {
  t.mock.method(globalThis, 'fetch', async () => Response.redirect('https://leanlauri.github.io/web-experiments/ants/', 301))
  const response = await worker.fetch(new Request(root + 'ants?play=1'))
  assert.equal(response.status, 301)
  assert.equal(response.headers.get('location'), root + 'ants/?play=1')
})
