import { schoolDate, cycle } from './daylight.js'
import { doors, relocate } from './house.js'
import { familyX, lookAfter } from './family.js'
import { playWith } from './play.js'

export const partyLimit = 5 // One sleeping bag or train seat per player.
export const partySlots = [1, 3, 2, 0, 4]
export const invitationTime = 60
export const socialActions = ['invitePlayer', 'answerInvite', 'cancelInvite', 'leaveParty', 'together']
const kinds = ['playdate', 'sleepover']
const games = ['party', 'train', 'blocks', 'tent', 'picnic', 'lightsOut']
const available = (p) => p && !p.sling && !p.classroom && !p.trip

// Invitations and guest lists belong to this live village, never to a save
// or a reusable house number. A party is indexed by each of its members.
export class Gatherings {
  invitations = new Map()
  parties = new Map()
  nextToken = 1

  cancel(id) {
    const request = this.invitations.get(id)
    if (!request) return
    this.invitations.delete(request.from)
    this.invitations.delete(request.to)
  }

  leave(game, id, moving = false) {
    this.cancel(id)
    const group = this.parties.get(id)
    if (!group) return
    this.parties.delete(id)
    group.ids = group.ids.filter((other) => other !== id)
    if (group.host === id || group.ids.length === 1) {
      for (const other of group.ids) {
        this.parties.delete(other)
        this.cancel(other)
        if (other !== group.host) game.outside(game.players.get(other), doors[other - 1])
      }
    }
    if (!moving && id !== group.host) game.outside(game.players.get(id), doors[id - 1])
  }

  update(game, day) {
    for (const req of this.invitations.values())
      if (game.time >= req.until) {
        this.cancel(req.from)
        game.events.push({ id: req.from, action: 'inviteExpired', personal: true })
      }
    for (const group of this.parties.values()) if (group.day !== day) this.leave(game, group.host)
  }

  handle(game, p, { action, choice, kind }) {
    const id = p.id
    const pending = this.invitations.get(id)
    const current = this.parties.get(id)
    if (action === 'leaveParty') return this.leave(game, id)
    if (action === 'cancelInvite') {
      if (pending?.from === id && pending.token === choice) this.cancel(id)
      return
    }
    if (action === 'together') {
      if (current && games.includes(kind) && game.time >= (p.until.together ?? 0)) {
        p.until.together = game.time + 0.2
        this.play(game, current, kind)
      }
      return
    }
    if (!available(p)) return
    if (action === 'invitePlayer') {
      const guest = game.players.get(choice)
      if (!kinds.includes(kind) || guest === p || pending) return
      if (
        !available(guest) ||
        this.invitations.has(choice) ||
        this.parties.has(choice) ||
        p.until.invitePlayer > game.time
      ) {
        game.events.push({ id, action: 'inviteBusy', personal: true })
        return
      }
      if (current && (current.host !== id || current.kind !== kind || current.ids.length >= partyLimit))
        return
      const request = {
        from: id,
        to: choice,
        kind,
        token: this.nextToken++,
        until: game.time + invitationTime,
      }
      this.invitations.set(id, request)
      this.invitations.set(choice, request)
      p.until.invitePlayer = game.time + 2
      return
    }
    if (action !== 'answerInvite' || pending?.to !== id || pending.token !== choice) return
    this.cancel(id)
    const host = game.players.get(pending.from)
    if (kind !== 'accept') {
      game.events.push({ id: pending.from, action: 'inviteDeclined', personal: true })
      return
    }
    if (current || !available(host) || game.time >= pending.until) return
    const group = this.parties.get(host.id) ?? {
      host: host.id,
      kind: pending.kind,
      ids: [],
      day: schoolDate(game.time).day,
    }
    if (group.host !== host.id || group.kind !== pending.kind || group.ids.length >= partyLimit) return
    delete host.until.invitePlayer
    const playroom = group.ids.length ? host.playroom : group.kind === 'playdate'
    for (const member of group.ids.length ? [p] : [host, p]) {
      if (member.inside) game.leaveCottage(member)
      delete member.outing
      group.ids.push(member.id)
      this.parties.set(member.id, group)
      const offset = (partySlots[group.ids.length - 1] - 2) * 1.27
      relocate(member, (playroom ? 0 : familyX) + offset, 2.4, playroom)
      Object.assign(member.twin, { x: member.x, z: member.z - 1.74, speed: 0 })
      if (game.gallery.has(member)) member.toys = { gallery: game.gallery.get(member) }
    }
    this.syncToys(game, host)
  }

  play(game, group, kind) {
    if (kind === 'lightsOut' && group.kind !== 'sleepover') return
    for (const [index, id] of group.ids.entries()) {
      const p = game.players.get(id)
      const offset = (partySlots[index] - 2) * 1.27
      const den = kind === 'picnic' || kind === 'lightsOut'
      relocate(p, (den ? familyX : 0) + offset, kind === 'lightsOut' ? -2.95 : 1.45, !den)
      if (['train', 'blocks', 'tent'].includes(kind)) {
        playWith(p, kind, undefined, game.time)
        if (kind === 'blocks') {
          p.x = -3.1 + (partySlots[index] % 3) * 1.33
          p.z = partySlots[index] < 3 ? 1.05 : 3.13
        }
      } else {
        p.activity = kind === 'lightsOut' ? 'sleep' : kind
        p.finish = kind === 'lightsOut' ? (group.day + 1) * cycle : game.time + 8
      }
      const event = { id, action: kind, inside: true, x: p.x, y: 0, z: p.z, angle: 0 }
      if (lookAfter(p, kind)) event.care = p.care
      game.events.push(event)
    }
    this.syncToys(game, game.players.get(group.host))
  }

  // The train and block tower are in the room. Keep personal books, craft
  // projects and the gallery out of the shared state.
  syncToys(game, player) {
    const group = this.parties.get(player.id)
    if (!group || !player.toys) return
    for (const id of group.ids) {
      if (id === player.id) continue
      const other = game.players.get(id)
      other.toys ??= {}
      for (const key of ['angle', 'start', 'speed', 'stack', 'stackedAt']) other.toys[key] = player.toys[key]
    }
  }

  snapshot() {
    if (!this.invitations.size && !this.parties.size) return
    const byPlayer = {}
    for (const [id, party] of this.parties) byPlayer[id] = { party }
    for (const [id, invite] of this.invitations) (byPlayer[id] ??= {}).invite = invite
    return byPlayer
  }
}

// Only send the parts needed to draw another guest in this room.
export function guestView(p) {
  const {
    id,
    character,
    displayName,
    hat,
    hatStyle,
    accessory,
    inside,
    playroom,
    activity,
    x,
    y,
    z,
    speed,
    angle,
    toys,
  } = p
  return {
    id,
    character,
    displayName,
    hat,
    hatStyle,
    accessory,
    inside,
    playroom,
    activity,
    x,
    y,
    z,
    speed,
    angle,
    toys: toys && { angle: toys.angle, start: toys.start, speed: toys.speed },
  }
}
