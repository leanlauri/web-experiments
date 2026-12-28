import { partyLimit } from './gatherings.js'
import { games } from './classGames.js'
import { portrait } from './portraits.js'
import { t } from './language.js'

const $ = (selector) => document.querySelector(selector)
export const partyName = (kind) => (kind === 'sleepover' ? 'Sleepover' : 'Playdate')

function face(p) {
  const img = document.createElement('canvas')
  img.width = img.height = 96
  portrait(img.getContext('2d'), p.character, 48, 48, 90)
  img.setAttribute('aria-hidden', 'true')
  return img
}

// Insert names as player text after the translated controls are built.
function label(p, tag = 'span') {
  const node = document.createElement(tag)
  node.translate = false
  node.textContent = p.displayName
  return node
}

export function playerMenu(session, show, travel, screen = 'players') {
  const { players, social } = session.frame
  const { invite, party } = social || {}
  const me = session.id
  const find = (id) => players.find((p) => p.id === id)
  const hosting = party?.host === me
  const others = players.filter((p) => p.id !== me && !party?.ids.includes(p.id))
  const panel = (title, body) => show(title, `<div id="socialMenu">${body}</div>`)
  if (invite) {
    const incoming = invite.to === me
    const other = find(incoming ? invite.from : invite.to)
    panel(
      partyName(invite.kind),
      `
      <strong class="season" id="inviteName"></strong>
      <p>${incoming ? 'You’re invited to my house!' : 'Waiting for an answer…'}</p>
      <p>Everyone can choose a group game. You can leave at any time.</p>
      ${
        incoming
          ? '<button id="acceptInvite" class="green" data-icon="check">Join in</button><button id="declineInvite" class="cream">No thanks</button>'
          : '<button id="cancelInvite" class="cream">Cancel invitation</button>'
      }`,
    )
    $('#inviteName').append(label(other))
    if (incoming) {
      $('#acceptInvite').onclick = () => travel('answerInvite', 'accept', invite.token)
      $('#declineInvite').onclick = () => travel('answerInvite', 'decline', invite.token)
    } else $('#cancelInvite').onclick = () => travel('cancelInvite', undefined, invite.token)
  } else if (party && screen !== 'more') {
    const sleeping = find(me).activity === 'sleep'
    panel(
      partyName(party.kind),
      `
      <div class="partyGuests"></div>
      ${
        sleeping
          ? '<button class="gold" id="wakeGuest" data-icon="sun">Wake up</button>'
          : `
      <div class="plans groupGames">
        <button class="pink" data-group="party" data-icon="music">Dance together</button>
        <button class="gold" data-group="train" data-icon="train">Ride the train</button>
        <button class="green" data-group="blocks" data-icon="blocks">Stack blocks</button>
        <button class="blue" data-group="tent" data-icon="tent">Go in the tent</button>
      </div>
      <button class="cream" data-group="picnic" data-icon="berry">Snack time</button>
      ${party.kind === 'sleepover' ? '<button class="blue" data-group="lightsOut" data-icon="moon">Lights out</button>' : ''}`
      }
      ${hosting && party.ids.length < partyLimit && others.length ? '<button class="gold" id="inviteMore" data-icon="heart">Invite another player</button>' : ''}
      <button class="cream" id="leaveParty">${hosting ? 'End visit' : 'Leave visit'}</button>`,
    )
    for (const id of party.ids) {
      const member = find(id)
      const badge = label(member)
      badge.prepend(face(member))
      $('.partyGuests').append(badge)
    }
    for (const b of document.querySelectorAll('[data-group]'))
      b.onclick = () => travel('together', b.dataset.group)
    if ($('#wakeGuest')) $('#wakeGuest').onclick = () => travel('use')
    if ($('#inviteMore')) $('#inviteMore').onclick = () => playerMenu(session, show, travel, 'more')
    $('#leaveParty').onclick = () => travel('leaveParty')
  } else {
    panel(
      'Invite a player',
      `<p>${others.length ? 'Pick a friend to visit your house.' : 'Other players will appear here when they join the village.'}</p>
      ${others
        .map(
          (p) => `<div class="inviteRow" data-player="${p.id}">
        <strong></strong><div class="plans">
        ${['playdate', 'sleepover']
          .filter((kind) => !party || kind === party.kind)
          .map(
            (kind) =>
              `<button data-invite="${kind}" data-icon="${kind === 'playdate' ? 'blocks' : 'moon'}" class="${kind === 'playdate' ? 'pink' : 'blue'}">${partyName(kind)}</button>`,
          )
          .join('')}
        </div></div>`,
        )
        .join('')}
      ${others.length ? '<p>Everyone can choose a group game. You can leave at any time.</p>' : ''}
      ${party ? '<button class="cream" id="backParty">Back</button>' : ''}`,
    )
    for (const row of document.querySelectorAll('.inviteRow')) {
      const other = find(Number(row.dataset.player))
      row.querySelector('strong').append(label(other))
      for (const b of row.querySelectorAll('[data-invite]'))
        b.onclick = () => travel('invitePlayer', b.dataset.invite, other.id)
    }
    if ($('#backParty')) $('#backParty').onclick = () => playerMenu(session, show, travel)
  }
  $('#socialMenu').refresh = () => playerMenu(session, show, travel, screen)
}

export function updateVisits(session, before, show, travel, close, tip) {
  const { social, players } = session.frame
  const old = before?.social
  const changed = old?.party?.ids.join() !== social?.party?.ids.join()
  const invitation = old?.invite?.token !== social?.invite?.token
  if (changed) {
    if (!old?.party || !social?.party) {
      if ($('dialog[open]')) close()
      tip(social?.party ? 'Everyone’s here! Choose a game together.' : 'Thanks for coming! ♥')
      return
    }
    tip(social.party.ids.length > old.party.ids.length ? 'A friend joined!' : 'A friend went home.')
  }
  if (invitation && social?.invite) {
    if ($('#invitePlayers') || $('#socialMenu')) playerMenu(session, show, travel)
    if (social.invite.to === session.id) tip('An invitation! Tap the heart to answer.', 4000)
    else tip('Invitation sent!')
    return
  }
  if (invitation && !social?.invite && $('#socialMenu')) return close()
  if (
    $('#socialMenu') &&
    (changed ||
      players.some(
        (p, i) =>
          p.displayName !== before.players[i]?.displayName ||
          p.character !== before.players[i]?.character ||
          p.id !== before.players[i]?.id,
      ) ||
      players.length !== before.players.length)
  )
    $('#socialMenu').refresh()
}

// The live roll is separate from the plush classmates, so a player who
// picked the same character can still be recognised by their own name.
export function schoolRoll(pupils, run) {
  const roll = $('#schoolPlayers')
  if (!roll) return
  const key = JSON.stringify(
    pupils.map(({ id, character, displayName, mode }) => [id, character, displayName, mode]),
  )
  if (roll.dataset.roll === key) return
  roll.dataset.roll = key
  roll.hidden = !pupils.length
  roll.replaceChildren()
  for (const p of pupils) {
    const badge = document.createElement(p.mode ? 'button' : 'span')
    badge.className = p.mode ? 'green' : 'classmate'
    const text = label(p, 'strong')
    if (p.mode) {
      const join = document.createElement('small')
      join.textContent = t('Join') + ' · ' + t(games[p.mode].name)
      text.append(join)
      badge.onclick = () => run(p.mode)
    }
    badge.dataset.pupil = p.id
    badge.append(face(p), text)
    roll.append(badge)
  }
}
