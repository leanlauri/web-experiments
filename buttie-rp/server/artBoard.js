import { atSchool } from '../src/trails.js'
import { subjects, width, height } from '../src/portraits.js'

// Only send the wall to pupils who have their art desk open. Nothing is
// written to a save, to the analytics service or to durable storage.
export class ArtBoard {
  constructor(peers) {
    this.peers = peers
  }
  handle(peer, input, privateRoom) {
    const p = peer.player
    if (input.kind === 'close') return this.leave(peer)
    if (p.sling || p.classroom || (!atSchool(p) && !p.playroom)) return
    if (input.kind === 'open') {
      peer.art = true
      this.refresh(peer)
      return
    }
    if (!peer.art || Date.now() < peer.nextCard) return
    if (
      input.kind === 'picture' &&
      privateRoom &&
      typeof input.pixels === 'string' &&
      input.pixels.length === width * height &&
      /^[0-7]+$/.test(input.pixels)
    ) {
      peer.card = { pixels: input.pixels }
    } else if (input.kind === 'portrait' && Number.isInteger(input.choice) && subjects[input.choice]) {
      peer.card = { subject: input.choice }
    } else return
    peer.nextCard = Date.now() + 400
    this.refresh()
  }
  leave(peer) {
    peer.art = false
    if (peer.card) {
      delete peer.card
      this.refresh()
    }
  }
  refresh(only) {
    const artists = [...this.peers.values()].filter((p) => p.art && p.socket)
    const cards = artists
      .filter((p) => p.card)
      .map((p) => ({ id: p.player.id, artist: p.player.character, ...p.card }))
    for (const peer of only ? [only] : artists) {
      try {
        peer.socket.send(JSON.stringify({ artWall: cards }))
      } catch {
        /* The normal socket loop handles disconnects. */
      }
    }
  }
}
