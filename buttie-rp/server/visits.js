import { Game, appSwitchMs, limit } from '../src/village.js'

// A lost transport gets a grace period. A quiet but connected player does
// not have a deadline. Tickets are sent only in the owner's welcome packet.
export const gracePeriod = 5 * 60 * 1000

export class Visits {
  game = new Game()
  peers = new Map()

  enter(socket, now, ticket) {
    let peer = this.peers.get(ticket)
    if (ticket) {
      if (!peer || peer.expires <= now) return
      const previous = peer.socket
      peer.socket = socket
      // A stalled connection may still be open. Its late messages and close
      // event must no longer affect the newly attached player.
      previous?.close(4002, 'Connection replaced')
      this.game.players.set(peer.player.id, peer.player)
    } else {
      if (this.peers.size >= limit) return
      const reserved = [...this.peers.values()].map((other) => other.player.id)
      const player = this.game.addPlayer(reserved)
      peer = { player, socket, ticket: 'visit.' + crypto.randomUUID() }
      this.peers.set(peer.ticket, peer)
    }
    Object.assign(peer, { last: now, sent: 0, packets: 0, hideAt: Infinity, expires: Infinity })
    return peer
  }

  detach(peer, socket, now, left = false) {
    if (peer.socket !== socket) return
    peer.socket = null
    const p = peer.player
    p.dx = p.dz = p.turn = p.speed = 0
    // A mobile browser can drop its socket while the player shares a code.
    // Keep their avatar and online count steady during a brief app switch.
    peer.hideAt = left ? now : now + appSwitchMs
    peer.expires = left ? now : now + gracePeriod
    this.expire(now)
  }

  expire(now) {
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
