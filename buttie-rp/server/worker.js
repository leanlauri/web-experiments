import { DurableObject } from 'cloudflare:workers'
import { Game, limit, step, privateFrame } from '../src/village.js'

const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const randomCode = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => alphabet[b % 32]).join('')
const fail = (status, error) => Response.json({ error }, { status })
const mount = '/buttie-rp'
const prefix = mount + '/api/'
const room = (env, name) => env.VILLAGES.get(env.VILLAGES.idFromName(name))

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (url.pathname === mount || url.pathname === mount + '/index.html') {
      url.pathname = mount + '/'
      return Response.redirect(url, 308)
    }
    if (!url.pathname.startsWith(prefix)) {
      if (!url.pathname.startsWith(mount + '/')) return fail(404, 'Unknown endpoint')
      url.pathname = url.pathname.slice(mount.length)
      return env.ASSETS.fetch(new Request(url, request))
    }
    const action = url.pathname.slice(prefix.length)
    if (action === 'health') return Response.json({ status: 'ok' })
    const origin = request.headers.get('Origin')
    if (origin && origin !== url.origin && origin !== env.GAME_ORIGIN) return fail(403, 'Wrong origin')
    if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') return fail(426, 'WebSocket required')
    if (action === 'quick') {
      // Each upgrade reserves a slot atomically. Fill public villages in order.
      for (let i = 0; i < 24; i++) {
        const response = await room(env, 'public-' + i).fetch(request)
        if (response.status !== 409) return response
      }
      return fail(503, 'All villages full')
    }
    if (action === 'create') {
      const code = randomCode()
      url.pathname = '/open/' + code
      return room(env, code).fetch(new Request(url, request))
    }
    if (/^join\/[A-HJ-NP-Z2-9]{6}$/.test(action)) return room(env, action.slice(5)).fetch(request)
    return fail(404, 'Unknown village')
  },
}

export class Village extends DurableObject {
  game = new Game()
  clients = new Map()
  code = ''
  timer = null

  fetch(request) {
    const path = new URL(request.url).pathname
    if (path.startsWith('/open/')) {
      if (this.clients.size) return fail(409, 'Code already in use')
      this.code = path.slice(6)
    } else if (path.startsWith(prefix + 'join/') && !this.clients.size) {
      return fail(404, 'Village closed')
    }
    if (this.clients.size >= limit) return fail(409, 'Village full')
    const [client, socket] = Object.values(new WebSocketPair())
    const { id } = this.game.addPlayer()
    const peer = { id, last: Date.now(), packets: 0 }
    this.clients.set(socket, peer)
    socket.accept()
    socket.addEventListener('message', ({ data }) => {
      if (typeof data !== 'string' || data.length > 200 || ++peer.packets > 16) return
      try {
        this.game.input(id, JSON.parse(data))
        peer.last = Date.now()
      } catch {
        socket.close(1003, 'Invalid input')
      }
    })
    socket.addEventListener('close', () => this.leave(socket))
    socket.addEventListener('error', () => this.leave(socket))
    socket.send(JSON.stringify({ id, code: this.code }))
    this.timer ??= setInterval(() => this.update(), step * 2000)
    return new Response(null, { status: 101, webSocket: client })
  }

  update() {
    this.game.tick()
    this.game.tick()
    const frame = this.game.frame()
    const serialize = (snapshot) =>
      JSON.stringify(snapshot, (_, v) => (typeof v === 'number' ? Math.round(v * 1000) / 1000 : v))
    const street = serialize(privateFrame(frame, null))
    for (const [socket, peer] of this.clients) {
      peer.packets = 0
      if (Date.now() - peer.last > 25000) {
        this.leave(socket)
        continue
      }
      if (Date.now() - peer.last > 500) this.game.input(peer.id, { dx: 0, dz: 0 })
      try {
        const isHome = this.game.players.get(peer.id)?.inside
        socket.send(isHome ? serialize(privateFrame(frame, peer.id)) : street)
      } catch {
        this.leave(socket)
      }
    }
  }

  leave(socket) {
    const peer = this.clients.get(socket)
    if (!peer) return
    this.clients.delete(socket)
    this.game.players.delete(peer.id)
    try {
      socket.close(1000)
    } catch {
      /* Already closed. */
    }
    if (!this.clients.size) {
      clearInterval(this.timer)
      this.timer = null
      this.game = new Game()
      this.code = ''
    }
  }
}
