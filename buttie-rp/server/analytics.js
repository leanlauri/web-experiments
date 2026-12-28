import { DurableObject } from 'cloudflare:workers'
import { actions, games, levels, maxSamples, modes, sampleMs, uuid } from '../src/metrics.js'

const service = 'https://usage-analytics.createdinformed.com'
const endpoint = '/api/v1/projects/buttie-rp/events'
const idleMs = 24 * 60 * 60 * 1000
const json = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
const fail = (status) => json({ error: 'Analytics unavailable' }, status)

async function bodyOf(request) {
  const maxBytes = 8192
  if (!request.body || Number(request.headers.get('Content-Length')) > maxBytes) return
  const reader = request.body.getReader()
  const decoder = new TextDecoder()
  let text = '',
    size = 0
  for (;;) {
    const { value, done } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > maxBytes) {
      await reader.cancel()
      return
    }
    text += decoder.decode(value, { stream: true })
  }
  try {
    return JSON.parse(text + decoder.decode())
  } catch {
    /* Invalid JSON. */
  }
}

const known = (labels, key) => typeof key === 'string' && Object.hasOwn(labels, key)
const validId = (id) => typeof id === 'string' && uuid.test(id)
function validSample(s) {
  if (!s || typeof s !== 'object' || Array.isArray(s)) return false
  if (s.action !== undefined) return Object.keys(s).length === 1 && known(actions, s.action)
  return (
    Object.keys(s).length === 5 &&
    known(modes, s.mode) &&
    known(levels, s.level) &&
    known(games, s.mini) &&
    typeof s.visit === 'boolean' &&
    Number.isInteger(s.durationMs) &&
    s.durationMs > 0 &&
    s.durationMs <= sampleMs + 1000
  )
}

export async function analyticsRequest(request, env, action) {
  if (!['session', 'activity'].includes(action)) return fail(404)
  if (request.method !== 'POST') return fail(405)
  if (
    request.headers.get('Origin') !== new URL(request.url).origin ||
    ![null, 'same-origin'].includes(request.headers.get('Sec-Fetch-Site'))
  )
    return fail(403)
  if (request.headers.get('Content-Type')?.split(';')[0] !== 'application/json') return fail(415)
  if (!env.USAGE_ANALYTICS_KEY) return fail(503)
  const { success } = await env.ANALYTICS_LIMIT.limit({
    key: request.headers.get('CF-Connecting-IP') ?? 'local',
  })
  if (!success) return fail(429)
  const body = await bodyOf(request)
  if (!body || typeof body !== 'object' || Array.isArray(body)) return fail(400)
  if (action === 'session') {
    if (Object.keys(body).length !== 1 || !validId(body.install)) return fail(400)
    body.session = crypto.randomUUID()
  } else {
    if (!validId(body.session)) return fail(401)
    if (
      Object.keys(body).length !== 3 ||
      !Number.isSafeInteger(body.sequence) ||
      body.sequence < 1 ||
      !Array.isArray(body.samples) ||
      !body.samples.length ||
      body.samples.length > maxSamples ||
      !body.samples.every(validSample)
    )
      return fail(400)
  }
  const sessions = env.ANALYTICS_SESSIONS
  return sessions.get(sessions.idFromName(body.session)).fetch('https://analytics.internal/' + action, {
    method: 'POST',
    body: JSON.stringify({ ...body, country: request.cf?.country }),
  })
}

// Count every interval once in the total and once in each dashboard breakdown.
function summarize(samples) {
  const times = new Map(),
    events = []
  let total = 0
  for (const { action, mode, level, mini, visit, durationMs } of samples) {
    if (action) {
      events.push({ kind: 'action', name: actions[action] })
      continue
    }
    if (visit) events.push({ kind: 'area_visit', name: levels[level] })
    total += durationMs
    for (const name of ['Game type: ' + modes[mode], 'Level: ' + levels[level], 'Mini-game: ' + games[mini]])
      times.set(name, (times.get(name) ?? 0) + durationMs)
  }
  if (total) events.push({ kind: 'play_time', durationMs: total })
  for (const [name, durationMs] of times) events.push({ kind: 'feature_time', name, durationMs })
  return { total, events: events.map((event) => ({ ...event, id: crypto.randomUUID() })) }
}

async function forward(env, install, events, country) {
  const url = new URL(endpoint, env.USAGE_ANALYTICS_ORIGIN ?? service)
  for (let i = 0; i < events.length; i += 20) {
    const result = await fetch(url, {
      method: 'POST',
      redirect: 'manual',
      signal: AbortSignal.timeout(5500),
      headers: {
        Authorization: 'Bearer ' + env.USAGE_ANALYTICS_KEY,
        'Content-Type': 'application/json',
        ...(country ? { 'X-UsageAnalytics-Country': country } : {}),
      },
      body: JSON.stringify({ projectVisitorId: install, events: events.slice(i, i + 20) }),
    })
    await result.body?.cancel()
    if (!result.ok) throw new Error('UsageAnalytics returned HTTP ' + result.status)
  }
}

// Separate from the village simulation so a slow collector cannot stall a game.
export class AnalyticsSession extends DurableObject {
  async fetch(request) {
    const body = await request.json()
    const { storage } = this.ctx
    return this.ctx.blockConcurrencyWhile(async () => {
      const now = Date.now()
      const state = await storage.get('session')
      if (new URL(request.url).pathname === '/session' && !state) {
        await storage.put('session', { install: body.install, started: now, sequence: 0, used: 0 })
        await storage.setAlarm(now + idleMs)
        return json({ session: body.session })
      }
      if (!state) return fail(401)
      if (body.sequence <= state.sequence) return json({ ok: true })
      if (body.sequence !== state.sequence + 1) return fail(409)
      if (!state.pending) {
        const batch = summarize(body.samples)
        if (state.used + batch.total > now - state.started + 10_000) return fail(409)
        // Save the IDs before the first write. Even if only part arrives,
        // retries submit the same IDs and the collector counts each once.
        state.pending = { ...batch, country: body.country }
        await storage.put('session', state)
      }
      try {
        await forward(this.env, state.install, state.pending.events, state.pending.country)
      } catch (error) {
        console.warn('Buttie RP analytics submission failed.', error.message)
        return fail(502)
      }
      state.used += state.pending.total
      state.sequence = body.sequence
      delete state.pending
      await storage.put('session', state)
      await storage.setAlarm(Date.now() + idleMs)
      return json({ ok: true })
    })
  }
  async alarm() {
    await this.ctx.storage.deleteAll()
  }
}
