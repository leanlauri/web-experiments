import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, privateFrame, appSwitchMs } from '../src/village.js'
import { Visits } from '../server/visits.js'
import { invitationTime, partyLimit } from '../src/gatherings.js'
import { schoolStatus } from '../src/attendance.js'
import { cycle, dayLength } from '../src/daylight.js'
import { atSchool } from '../src/trails.js'
import { openFloor } from '../src/house.js'

function setup(n = 3) {
  const g = new Game()
  for (let i = 0; i < n; i++) g.addPlayer()
  return helpers(g)
}
function helpers(g) {
  const player = (id) => g.players.get(id)
  const read = (id) => privateFrame(g.frame(), id)
  const act = (id, action, choice, kind) => g.input(id, { dx: 0, dz: 0, action, choice, kind })
  function invite(to = 2, kind = 'playdate', from = 1) {
    act(from, 'invitePlayer', to, kind)
    return read(to).social?.invite?.token
  }
  function accept(to = 2, kind = 'playdate', from = 1) {
    const token = invite(to, kind, from)
    assert.ok(token)
    act(to, 'answerInvite', token, 'accept')
    g.tick()
    assert.ok(read(to).social?.party)
  }
  return { g, player, read, act, invite, accept }
}

test('a visit needs a live invitation addressed to the player who accepts it', () => {
  const { g, player, read, act, invite } = setup()
  assert.equal(invite(1), undefined)
  assert.equal(invite(2, 'holiday'), undefined)
  assert.equal(invite(12), undefined)
  const token = invite()
  assert.equal(read(3).social, undefined)
  assert.equal(read(null).social, undefined)
  act(3, 'answerInvite', token, 'accept')
  act(1, 'answerInvite', token, 'accept')
  act(2, 'answerInvite', token + 1, 'accept')
  assert.ok([...g.players.values()].every((p) => !p.inside))
  act(2, 'answerInvite', token, 'decline')
  assert.ok(!read(1).social)
  g.time += 3
  const another = invite()
  act(2, 'answerInvite', token, 'accept')
  assert.equal(read(2).social.invite.token, another)
  act(1, 'cancelInvite', another)
  assert.equal(read(2).social, undefined)
  g.time += 3
  const expired = invite()
  g.time += invitationTime
  g.tick()
  act(2, 'answerInvite', expired, 'accept')
  assert.ok(!player(2).inside && !read(1).social)
})

test('guests share the train and tower, while private toys, invitations and cottage events stay private', () => {
  const { g, player, read, act, accept } = setup()
  accept()
  const host = player(1),
    guest = player(2)
  assert.ok(host.playroom && guest.playroom && host.x !== guest.x)
  assert.deepEqual(read(2).social.party.ids, [1, 2])
  assert.equal(read(3).social, undefined)
  act(1, 'together', undefined, 'blocks')
  host.toys.gallery = 7
  act(1, 'use')
  assert.equal(guest.toys.stack, 1)
  act(2, 'use')
  assert.equal(host.toys.stack, 2)
  assert.ok(!read(2).players[0].toys.gallery)
  assert.equal(read(3).players[0].x, undefined)
  g.time++
  act(2, 'together', undefined, 'train')
  act(1, 'use')
  assert.equal(host.toys.speed, 2)
  assert.equal(guest.toys.speed, 2)
  assert.equal(guest.toys.start, host.toys.start)
  act(1, 'stink')
  const frame = g.frame()
  assert.ok(privateFrame(frame, 2).events.some((e) => e.action === 'stink'))
  assert.deepEqual(privateFrame(frame, 3).events, [])
  assert.equal(read(2).players[0].stink, undefined)
  act(2, 'leaveParty')
  assert.ok(!guest.inside && host.inside)
  assert.ok(!read(1).social)
  assert.equal(read(2).players[0].x, undefined)
})

test('five players can sleep together, wake separately and go home at dawn without skipping time', () => {
  const { g, player, read, act, accept, invite } = setup(6)
  g.time = dayLength + 1
  for (let id = 2; id <= partyLimit; id++) {
    accept(id, 'sleepover')
    g.time += 3
  }
  assert.equal(invite(6, 'sleepover'), undefined)
  assert.equal(invite(6, 'sleepover', 2), undefined)
  const time = g.time
  act(3, 'together', undefined, 'lightsOut')
  assert.equal(g.time, time)
  const group = read(3).social.party.ids.map(player)
  assert.equal(new Set(group.map((p) => p.x)).size, partyLimit)
  for (const p of group) {
    assert.equal(p.activity, 'sleep')
    assert.ok(openFloor(p.x, p.z, false))
  }
  act(2, 'use')
  assert.equal(player(2).activity, '')
  assert.equal(player(1).activity, 'sleep')
  act(2, 'leaveParty')
  assert.deepEqual(read(1).social.party.ids, [1, 3, 4, 5])
  g.time = cycle - 0.01
  g.tick()
  assert.equal(read(1).social, undefined)
  assert.ok(player(1).inside && !player(1).activity)
  assert.ok(group.slice(1).every((p) => !p.inside))
})

test('leaving or going to class ends the right visit and school attendance stays individual', () => {
  const { g, player, act, accept, read } = setup()
  accept(2, 'sleepover')
  player(1).attended = 0
  g.time = dayLength - 0.01
  g.tick()
  assert.equal(read(1).social, undefined)
  assert.ok(player(2).sling && !player(1).sling)
  assert.ok(schoolStatus(player(1), g.time).done)
  const other = setup()
  other.accept()
  other.act(1, 'goSchool')
  assert.ok(atSchool(other.player(1)) && !other.player(2).inside)
  assert.equal(other.read(2).social, undefined)
  act(1, 'home')
  assert.ok(!player(1).inside)
})

test('short mobile interruptions preserve parties but a vacated player number cannot inherit a visit', () => {
  const v = new Visits()
  const a = v.enter({}, 0),
    b = v.enter({}, 0)
  const { accept, read, invite, act } = helpers(v.game)
  accept()
  v.detach(b, b.socket, 1)
  v.expire(appSwitchMs)
  assert.equal(v.enter({}, appSwitchMs, b.ticket), b)
  assert.ok(read(2).social.party)
  v.detach(b, b.socket, appSwitchMs + 1)
  v.expire(2 * appSwitchMs + 2)
  assert.equal(read(1).social, undefined)
  const c = v.enter({}, 61000)
  v.game.time += 3
  const token = invite(c.player.id)
  v.detach(c, c.socket, 62000, true)
  const d = v.enter({}, 63000)
  assert.equal(c.player.id, d.player.id)
  act(d.player.id, 'answerInvite', token, 'accept')
  assert.equal(read(d.player.id).social, undefined)
  assert.ok(!d.player.inside)
  assert.equal(read(a.player.id).social, undefined)
})

test('school shows all present players and outfits across lessons, keeping game scores and time out separate', () => {
  const { g, read, act, player } = setup(8)
  for (let id = 1; id <= 8; id++) act(id, 'goSchool')
  g.tick()
  assert.ok([...g.players.values()].every(atSchool))
  assert.equal(read(1).pupils.length, 7)
  assert.equal(new Set([...g.players.values()].map((p) => p.x + ',' + p.z)).size, 8)
  act(2, 'classRun', undefined, 'tag')
  act(3, 'classRun', undefined, 'hunt')
  player(4).classroom = { until: 5 }
  g.input(2, { dx: 0, dz: 0, character: 'Bear', nickname: 'Peach', hat: true })
  const [friend] = read(1).pupils
  assert.equal(friend.displayName, 'Peach')
  assert.equal(friend.character, 'Bear')
  assert.equal(friend.hat, true)
  assert.equal(friend.mode, 'tag')
  assert.ok(!read(1).pupils.some((p) => p.id === 4))
  assert.equal(read(3).players[1].classroom, undefined)
  assert.equal(read(3).pupils[1].mode, 'tag')
  assert.equal(read(4).pupils, undefined)
  act(5, 'remote')
  assert.equal(read(5).pupils, undefined)
  assert.ok(!read(1).pupils.some((p) => p.id === 5))
})
