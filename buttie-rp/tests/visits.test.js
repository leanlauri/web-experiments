import test from 'node:test'
import assert from 'node:assert/strict'
import { Visits, gracePeriod, quickRooms, canResume } from '../server/visits.js'
import { limit, privateFrame } from '../src/village.js'

test('Every Quick Play room can be resumed, including earlier village layouts', () => {
  for (const name of [...quickRooms, 'public-0', 'public-v2-8', 'public-v10-23', 'ABCD23'])
    assert.ok(canResume(name), name)
  for (const name of ['public-v999-1', 'public-v10-24', 'public-v11-01', 'public-0/', '123456', ''])
    assert.ok(!canResume(name), name)
})

test('Silence stops movement and reduces traffic without disconnecting idle players', () => {
  const visits = new Visits()
  const peer = visits.enter({}, 0)
  const { player, ticket } = peer
  visits.game.input(player.id, { dx: 1, dz: 0, turn: 1, yaw: 1.75 })
  visits.shouldSend(peer, 600)
  assert.equal(player.dx, 0)
  assert.equal(player.turn, 0)
  assert.equal(player.yaw, 1.75)
  const later = gracePeriod * 10
  visits.expire(later)
  assert.equal(visits.peers.get(ticket), peer)
  assert.ok(visits.shouldSend(peer, later))
  assert.equal(visits.shouldSend(peer, later + 100), false)
  peer.last = later + 150
  assert.ok(visits.shouldSend(peer, later + 160))
  assert.equal(visits.game.frame().players[0], player)
})

test('A host stays visible while sharing an invite and can resume just before 30 seconds', () => {
  const visits = new Visits()
  const old = {}
  const host = visits.enter(old, 0)
  visits.game.input(1, { dx: 1, dz: 0, turn: 1 })
  const { x, z, angle } = host.player
  visits.detach(host, old, 1000)
  assert.equal(visits.shouldSend(host, 1200), false)
  const guest = visits.enter({}, 1500)
  assert.equal(guest.player.id, 2)
  visits.game.tick()
  assert.equal(host.player.x, x)
  assert.equal(host.player.z, z)
  assert.equal(host.player.angle, angle)
  visits.expire(30_999)
  assert.equal(visits.game.frame().players.length, 2)
  const replacement = {}
  assert.equal(visits.enter(replacement, 30_999, host.ticket), host)
  visits.expire(31_000)
  assert.equal(visits.game.frame().players.length, 2)
  visits.detach(host, replacement, 32_000, true)
  assert.deepEqual(visits.game.frame().players, [guest.player])
  assert.equal(visits.enter({}, 32_001, host.ticket), undefined)
})

test('After 30 seconds away a player leaves the online count but keeps their slot and toys', () => {
  const visits = new Visits()
  const old = {}
  const peer = visits.enter(old, 0)
  const { ticket, player } = peer
  for (const action of ['home', 'use', 'playroom', 'train'])
    visits.game.input(player.id, { dx: 0, dz: 0, action })
  assert.ok(player.playroom)
  const train = player.toys
  assert.ok(train)
  visits.detach(peer, old, 1000)
  assert.equal(visits.game.frame().players.length, 1)
  assert.equal(visits.enter({}, 1200, 'fake'), undefined)
  for (let id = 2; id <= limit; id++) assert.equal(visits.enter({}, 1200).player.id, id)
  assert.equal(visits.enter({}, 1200), undefined)
  visits.expire(31_000)
  assert.equal(visits.game.players.has(player.id), false)
  assert.equal(visits.enter({}, 31_001), undefined)
  const current = {}
  assert.equal(visits.enter(current, 1000 + gracePeriod - 1, ticket).player, player)
  assert.equal(player.toys, train)
  visits.detach(peer, old, gracePeriod, true)
  assert.equal(peer.socket, current)
  assert.equal(visits.game.frame().players.length, limit)
  const other = privateFrame(visits.game.frame(), 2)
  assert.ok(!JSON.stringify(other).includes(ticket))
  assert.equal(other.players.find((p) => p.id === player.id).toys, undefined)
  visits.detach(peer, current, gracePeriod, true)
  assert.equal(visits.enter({}, gracePeriod + 1, ticket), undefined)
  const next = visits.enter({}, gracePeriod + 1)
  assert.equal(next.player.id, player.id)
  assert.equal(next.player.toys, undefined)
})

test('Replacing a stalled socket ignores late close events and only an interrupted visit can expire', () => {
  const visits = new Visits()
  const old = { close: () => visits.detach(peer, old, 123) }
  const peer = visits.enter(old, 0)
  const current = {}
  assert.equal(visits.enter(current, 123, peer.ticket), peer)
  assert.equal(visits.game.players.size, 1)
  visits.detach(peer, current, 124)
  visits.expire(124 + gracePeriod)
  assert.equal(visits.enter({}, 125 + gracePeriod, peer.ticket), undefined)
  assert.equal(visits.enter({}, 126 + gracePeriod).player.id, peer.player.id)
})
