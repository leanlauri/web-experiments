import { DurableObject } from 'cloudflare:workers'
import { step, privateFrame, roomAlphabet } from '../src/village.js'
import { atSchool } from '../src/trails.js'
import { Visits, gracePeriod, quickRooms, canResume } from './visits.js'
import { analyticsRequest } from './analytics.js'
export { AnalyticsSession } from './analytics.js'

const randomCode = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => roomAlphabet[b % roomAlphabet.length]).join('')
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
    if (action.startsWith('analytics/'))
      return analyticsRequest(request, env, action.slice('analytics/'.length))
    const origin = request.headers.get('Origin')
    if (origin && origin !== url.origin && origin !== env.GAME_ORIGIN) return fail(403, 'Wrong origin')
    if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') return fail(426, 'WebSocket required')
    if (action === 'quick') {
      for (const name of quickRooms) {
        url.pathname = '/' + name
        const response = await room(env, name).fetch(new Request(url, request))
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
    if (action.startsWith('resume/') && canResume(action.slice(7)))
      return room(env, action.slice(7)).fetch(request)
    return fail(404, 'Unknown village')
  },
}

export class Village extends DurableObject {
  visits = new Visits()
  timer = null
  cleanup = null

  fetch(request) {
    const path = new URL(request.url).pathname
    const resume = path.startsWith(prefix + 'resume/')
    const name = path.split('/').at(-1)
    const code = name.startsWith('public-') ? '' : name
    const now = Date.now()
    this.visits.expire(now)
    if (path.startsWith('/open/') && (this.visits.peers.size || this.visits.departed.size))
      return fail(409, 'Code already in use')
    if (path.startsWith(prefix + 'join/') && !this.visits.peers.size) return fail(404, 'Village closed')

    // Carry the private visit ticket outside the URL and all
    // shared game snapshots. Only its holder can reclaim this player.
    const ticket = resume ? request.headers.get('Sec-WebSocket-Protocol') : null
    if (resume && !/^(?:visit|save)\.[0-9a-f-]{36}$/.test(ticket)) return fail(400, 'Missing visit')
    const [client, socket] = Object.values(new WebSocketPair())
    const peer = this.visits.enter(socket, now, ticket)
    if (!peer && !resume) return fail(409, 'Village full')
    const response = new Response(null, {
      status: 101,
      webSocket: client,
      headers: resume ? { 'Sec-WebSocket-Protocol': ticket } : {},
    })
    socket.accept()
    if (!peer) {
      socket.close(4001, 'Visit expired')
      return response
    }
    clearTimeout(this.cleanup)
    const id = peer.player.id
    socket.addEventListener('message', ({ data }) => {
      if (
        peer.socket !== socket ||
        typeof data !== 'string' ||
        data.length > (code ? 2200 : 384) ||
        ++peer.packets > 16
      )
        return
      try {
        const input = JSON.parse(data)
        if (input?.action === 'artBoard') return this.visits.board.handle(peer, input, !!code)
        if (data.length > 384) return
        if (input?.action === 'leave') return this.detach(peer, socket, true)
        this.visits.game.input(id, input, !!code && this.visits.peers.size === 1)
        peer.last = Date.now()
      } catch {
        socket.close(1003, 'Invalid input')
      }
    })
    socket.addEventListener('close', (event) => this.detach(peer, socket, event.reason === 'Leave village'))
    socket.addEventListener('error', () => this.detach(peer, socket))
    socket.send(JSON.stringify({ id, code, room: name, ticket: peer.ticket, bookmark: peer.bookmark }))
    this.timer ??= setInterval(() => this.update(), step * 2000)
    return response
  }

  update() {
    const now = Date.now()
    const { game, peers } = this.visits
    this.visits.expire(now)
    game.tick()
    game.tick()
    const frame = game.frame()
    const serialize = (snapshot) =>
      JSON.stringify(snapshot, (_, v) => (typeof v === 'number' ? Math.round(v * 1000) / 1000 : v))
    const street = serialize(privateFrame(frame, null))
    for (const peer of peers.values()) {
      if (!this.visits.shouldSend(peer, now)) continue
      const { socket, player } = peer
      try {
        socket.send(
          player.inside ||
            player.classroom ||
            player.trip ||
            atSchool(player) ||
            frame.social?.[player.id] ||
            frame.events.some((e) => e.personal && e.id === player.id)
            ? serialize(privateFrame(frame, player.id))
            : street,
        )
      } catch {
        this.detach(peer, socket)
      }
    }
  }

  detach(peer, socket, left = false) {
    if (peer.socket !== socket) return
    this.visits.detach(peer, socket, Date.now(), left)
    try {
      socket.close(1000)
    } catch {
      /* Already closed. */
    }
    // A village with only backgrounded players needs no simulation ticks.
    if (![...this.visits.peers.values()].some((p) => p.socket)) {
      clearInterval(this.timer)
      this.timer = null
      this.cleanup = setTimeout(() => {
        this.visits = new Visits()
      }, gracePeriod)
    }
  }
}
