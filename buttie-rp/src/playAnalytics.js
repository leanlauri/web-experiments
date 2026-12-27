import { actions, sampleMs, maxSamples, uuid } from './metrics.js'

const installKey = 'buttie-analytics-id'
function visitor() {
  let id
  try {
    id = localStorage.getItem(installKey)
  } catch {
    /* Storage is optional. */
  }
  if (id && uuid.test(id)) return id
  id = crypto.randomUUID()
  try {
    localStorage.setItem(installKey, id)
  } catch {
    /* Use this page's ID only. */
  }
  return id
}

async function submit(path, body) {
  const response = await fetch('/buttie-rp/api/analytics/' + path, {
    method: 'POST',
    mode: 'same-origin',
    keepalive: true,
    redirect: 'error',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(20_000),
    body: JSON.stringify(body),
  })
  if (!response.ok) throw Object.assign(new Error('Analytics unavailable'), { status: response.status })
  return response.json()
}

// One human player per browser. The twin, villagers and other network
// players must never multiply the time recorded for this browser.
export function createPlayAnalytics({ identify = visitor, post = submit } = {}) {
  let install, session, opening, sending, batch, sample, previousLevel, lastAt
  let sequence = 1,
    nextOpen = 0
  const queue = []
  async function open() {
    install ??= identify()
    opening ??= post('session', { install })
      .then((data) => (session = data.session))
      .finally(() => {
        opening = null
      })
    return opening
  }
  function enqueue(record) {
    // Drop the oldest unsent records during a prolonged outage. Never
    // change the contents of a batch that might already have arrived.
    if (queue.length >= maxSamples * 8) queue.shift()
    queue.push(record)
  }
  function checkpoint() {
    if (!sample?.durationMs) return
    enqueue({ ...sample, visit: sample.level !== previousLevel })
    previousLevel = sample.level
    sample.durationMs = 0
  }
  function expire() {
    session = batch = previousLevel = null
    nextOpen = 0
    queue.length = 0
    sequence = 1
    if (sample) sample.durationMs = 0
  }
  async function drain() {
    if (opening) await opening
    while (session && (batch || queue.length)) {
      batch ??= queue.splice(0, maxSamples)
      try {
        await post('activity', { session, sequence, samples: batch })
      } catch (error) {
        if ([400, 401, 409].includes(error.status)) expire()
        throw error
      }
      batch = null
      sequence++
    }
  }
  function flush() {
    checkpoint()
    sending ??= drain().finally(() => {
      sending = null
    })
    return sending
  }
  function backgroundFlush() {
    void flush().catch(() => {})
  }
  function tick(now, context) {
    now = Math.round(now)
    if (session && sample) sample.durationMs += Math.max(0, Math.min(1000, now - lastAt))
    lastAt = now
    if (context && !session && !opening && now >= nextOpen) {
      nextOpen = now + sampleMs
      void open().catch(() => {})
    }
    const change =
      sample?.mode !== context?.mode || sample?.level !== context?.level || sample?.mini !== context?.mini
    const due = sample?.durationMs >= sampleMs
    if (change || due) checkpoint()
    if (change) sample = context ? { ...context, durationMs: 0 } : null
    if (due || (change && !context)) backgroundFlush()
  }
  function action(key) {
    if (sample && (session || opening) && Object.hasOwn(actions, key)) enqueue({ action: key })
  }
  function stop(now, leaving = false) {
    tick(now, null)
    if (leaving) previousLevel = null
    backgroundFlush()
  }
  return { tick, action, stop, flush, backgroundFlush }
}
