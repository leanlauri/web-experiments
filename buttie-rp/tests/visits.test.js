import test from 'node:test'
import assert from 'node:assert/strict'
import { Visits, gracePeriod } from '../server/visits.js'
import { limit, privateFrame } from '../src/village.js'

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

test('A disconnected player keeps their slot and personal toys without appearing online', () => {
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
  assert.equal(visits.game.frame().players.length, 0)
  assert.equal(visits.enter({}, 1200, 'fake'), undefined)
  for (let id = 2; id <= limit; id++) assert.equal(visits.enter({}, 1200).player.id, id)
  assert.equal(visits.enter({}, 1200), undefined)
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
