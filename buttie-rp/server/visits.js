import { ArtBoard } from './artBoard.js'
import { Game, appSwitchMs, limit, returnWindowMs } from '../src/village.js'
import { defaultName } from '../src/profile.js'

// A lost transport gets a grace period. A quiet but connected player does
// not have a deadline. Tickets are sent only in the owner's welcome packet.
export const gracePeriod = returnWindowMs

// Keep existing tickets valid when Quick Play starts using a new village layout.
const version = 13
export const quickRooms = Array.from({ length: 24 }, (_, i) => 'public-v' + version + '-' + i)
export function canResume(name) {
  if (/^[A-HJ-NP-Z2-9]{6}$/.test(name)) return true
  const match = /^public-(?:v([1-9]\d*)-)?(0|[1-9]\d*)$/.exec(name)
  if (!match || Number(match[2]) >= quickRooms.length) return false
  return !match[1] || (Number(match[1]) >= 2 && Number(match[1]) <= version)
}

export class Visits {
  game = new Game()
  peers = new Map()
  board = new ArtBoard(this.peers)
  // These players have left. They don't count towards capacity or reserve a number.
  departed = new Map()

  takeSave(key, now) {
    const saved = this.departed.get(key)
    const peer = saved ?? [...this.peers.values()].find((p) => p.bookmark === key)
    if (!peer || peer.socket || peer.expires <= now) return
    if (saved) {
      if (this.peers.size >= limit) return
      const { player } = peer
      const used = new Set([...this.peers.values()].map((p) => p.player.id))
      if (used.has(player.id)) {
        const old = player.id
        let id = 1
        while (used.has(id)) id++
        if (player.displayName === defaultName(old)) player.displayName = defaultName(id)
        player.id = id
      }
      this.departed.delete(key)
    } else this.peers.delete(peer.ticket)
    return peer.player
  }

  enter(socket, now, ticket) {
    let peer
    if (ticket && !ticket.startsWith('save.')) {
      peer = this.peers.get(ticket)
      if (!peer || peer.expires <= now) return
      const previous = peer.socket
      peer.socket = socket
      // A stalled connection may still be open. Its late messages and close
      // event must no longer affect the newly attached player.
      previous?.close(4002, 'Connection replaced')
    } else {
      // A one-use save can only restore an absent player. It can never
      // disconnect an active player like the tab's private visit ticket can.
      const player = ticket
        ? this.takeSave(ticket, now)
        : this.game.addPlayer([...this.peers.values()].map((p) => p.player.id))
      if (!player) return
      peer = {
        player,
        socket,
        ticket: 'visit.' + crypto.randomUUID(),
        bookmark: 'save.' + crypto.randomUUID(),
      }
      this.peers.set(peer.ticket, peer)
    }
    this.game.players.set(peer.player.id, peer.player)
    Object.assign(peer, { last: now, sent: 0, packets: 0, hideAt: Infinity, expires: Infinity })
    return peer
  }

  detach(peer, socket, now, left = false) {
    if (peer.socket !== socket) return
    this.board.leave(peer)
    peer.socket = null
    const p = peer.player
    p.dx = p.dz = p.turn = p.speed = 0
    // A mobile browser can drop its socket while the player shares a code.
    // Keep their avatar and online count steady during a brief app switch.
    peer.hideAt = now + appSwitchMs
    peer.expires = now + gracePeriod
    if (left) {
      this.peers.delete(peer.ticket)
      this.game.players.delete(p.id)
      this.departed.set(peer.bookmark, peer)
      if (this.departed.size > limit) this.departed.delete(this.departed.keys().next().value)
    }
    this.expire(now)
  }

  expire(now) {
    for (const [key, peer] of this.departed) if (peer.expires <= now) this.departed.delete(key)
    for (const [ticket, peer] of this.peers) {
      if (peer.hideAt <= now) this.game.players.delete(peer.player.id)
      if (peer.expires <= now) this.peers.delete(ticket)
    }
  }

  shouldSend(peer, now) {
    if (!peer.socket) return false
    peer.packets = 0
    const silent = now - peer.last
    if (silent > 500) peer.player.dx = peer.player.dz = peer.player.turn = 0
    // Avoid filling a sleeping tab's receive queue with a whole walk's worth
    // of frames. The first input after a pause restores the normal rate.
    if (silent > 2000 && now - peer.sent < 4000) return false
    peer.sent = now
    return true
  }
}
