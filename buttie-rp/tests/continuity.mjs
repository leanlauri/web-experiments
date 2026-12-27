import assert from 'node:assert/strict'

// Stand in for a slow on-device voice. Each line outlasts its original
// animation. Capture both the speech request and the caption at completion.
export async function slowVoices(page) {
  await page.addInitScript(() => {
    window.lines = []
    class Utterance {
      constructor(text) {
        this.text = text
      }
    }
    const engine = {
      speaking: false,
      getVoices: () => [{ lang: 'en-US', name: 'Example', localService: true }],
      speak(utterance) {
        this.speaking = true
        const delay = [2650, 6100, 4400][window.lines.length]
        this.timer = setTimeout(() => {
          window.lines.push([
            utterance.text,
            document.querySelector('#speech').hidden ? null : document.querySelector('#words').textContent,
          ])
          this.speaking = false
          utterance.onend?.()
        }, delay)
      },
      cancel() {
        if (this.speaking) window.lines.push('cut off')
        clearTimeout(this.timer)
        this.speaking = false
      },
    }
    Object.defineProperty(window, 'speechSynthesis', { value: engine })
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: Utterance })
  })
}

// Exercise a real Worker connection. Only the transport is interrupted.
export async function watchSockets(page) {
  await page.addInitScript(() => {
    window.WebSocket = class extends WebSocket {
      constructor(...args) {
        super(...args)
        if (this.url.includes('/buttie-rp/api/')) window.villageSocket = this
      }
    }
  })
}
export async function interrupt(page, id) {
  const resuming = page
    .waitForEvent('websocket', (ws) => ws.url().includes('/api/resume/'))
    .then(async (ws) => {
      const hello = await ws.waitForEvent('framereceived', ({ payload }) => JSON.parse(payload).id)
      assert.equal(JSON.parse(hello.payload).id, id)
      const snapshot = await ws.waitForEvent('framereceived', ({ payload }) => JSON.parse(payload).players)
      return JSON.parse(snapshot.payload).players.find((p) => p.id === id)
    })
  await page.evaluate(() => window.villageSocket.close(4003, 'Test interruption'))
  const player = await resuming
  await page.locator('#mode', { hasText: 'online' }).waitFor()
  assert.ok(await page.locator('#titles').isHidden())
  assert.ok(await page.locator('dialog').isHidden())
  return player
}

// Open a separate quiet village during the other tests. No input, pings or
// controller events for longer than the old 25-second automatic timeout.
export async function checkIdle(base) {
  const url = new URL('/buttie-rp/api/create', base)
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
  const idle = new WebSocket(url)
  const result = await new Promise((resolve) => {
    const timer = setTimeout(() => resolve('No frames after idle'), 40000)
    let since
    idle.onclose = () => resolve('Disconnected')
    idle.onmessage = ({ data }) => {
      const packet = JSON.parse(data)
      if (packet.id) since = performance.now()
      else if (performance.now() - since >= 28000) resolve('Still online')
    }
    idle.addEventListener('close', () => clearTimeout(timer))
  })
  idle.close(1000, 'Leave village')
  assert.equal(result, 'Still online')
  console.log('An idle socket stayed in its village past the old timeout')
}
