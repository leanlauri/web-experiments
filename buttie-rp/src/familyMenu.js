import { playerMenu } from './socialMenu.js'
import { guests, siblingsOf, twinOf, toyName, tasks, inDen, sleepingBags } from './family.js'
import { neighbours } from './house.js'
import { schoolStatus } from './attendance.js'
import { portrait } from './portraits.js'
import { speakLine } from './sound.js'

const $ = (selector) => document.querySelector(selector)
function paintFaces() {
  for (const canvas of document.querySelectorAll('dialog canvas[data-face]'))
    portrait(canvas.getContext('2d'), canvas.dataset.face, 50, 50, 94)
}
function face(name) {
  return `<canvas width="100" height="100" data-face="${name}"></canvas>`
}
function lineUp(names) {
  return `<div class="lineUp">${names.map((name) => `<span>${face(name)}${toyName(name)}</span>`).join('')}</div>`
}
export const question = 'Who wants to look after Butmin and Butsley together?'

export function askFamily(sheet, back, accept, progress) {
  const done = progress === tasks.length
  const prompt = done
    ? 'Thank you for taking such good care of the twins! Would you like another turn?'
    : question
  speakLine({ speaker: 'Mrs. Key', text: prompt })
  sheet(
    'Mrs. Key’s helpers',
    `
    ${lineUp(['Main Character', 'Butko', 'Butmin', 'Butsley'])}
    <p class="familyLine"><b>Mrs. Key</b> ${prompt}</p>
    <p>Share a snack, play together and tuck both twins in.</p>
    <div class="classLinks">
      <button class="gold" id="volunteer" data-icon="heart">We do!</button>
      <button class="cream" id="notNow">Maybe later</button>
    </div>`,
  )
  paintFaces()
  $('#notNow').onclick = back
  $('#volunteer').onclick = () => {
    speakLine({ speaker: 'Butty', text: 'We do!' })
    speakLine({ speaker: 'Butko', text: 'We’ll look after them together!' })
    accept()
  }
}

export function familyMenu(session, p, show, travel, invite = false) {
  if (session.frame.social?.party || session.frame.social?.invite) return playerMenu(session, show, travel)
  const host = neighbours[p.visit]?.name
  const guest = host || (guests.includes(p.camp?.guest) && p.camp.guest)
  const party = [p.character, twinOf(p.character), ...siblingsOf(p.character)]
  if (guest) party.push(guest)
  const step = p.care
  const clock = schoolStatus(p, session.frame.time)
  const skip = !clock.due && (session.local || (session.code && session.frame.players.length === 1))
  const sleeping = sleepingBags(p)
  if (invite && !p.camp) {
    show(
      'Sleepover',
      `${lineUp(party)}
    <p>${host ? `Stay with ${host} in the sleepover room!` : 'Who should come to your family sleepover?'}</p>
    ${session.local ? '' : '<button id="invitePlayers" class="green" data-icon="party">Invite a player</button>'}
    <button class="gold" id="familyOnly" data-icon="moon">${host ? 'Stay with ' + host : 'Just our family'}</button>
    ${
      host
        ? ''
        : `<div class="plans guests">${guests
            .filter((n) => n !== p.character)
            .map((n) => `<button class="cream" data-guest="${n}">${face(n)}${n}</button>`)
            .join('')}</div>`
    }`,
    )
    paintFaces()
    if ($('#invitePlayers')) $('#invitePlayers').onclick = () => playerMenu(session, show, travel)
    $('#familyOnly').onclick = () => travel('camp')
    for (const button of document.querySelectorAll('[data-guest]'))
      button.onclick = () => travel('camp', button.dataset.guest)
    return
  }
  show(
    p.camp ? 'Sleepover' : 'Family fun',
    `
    ${lineUp(party)}
    ${
      step === undefined
        ? '<p>Everyone joins in! Pick something to do together.</p>'
        : `
      <strong class="season">${step === 3 ? 'Mrs. Key · Thank you, helpers!' : 'Look after the twins · ' + step + ' / 3'}</strong>
      <p>${step === 3 ? 'Butmin and Butsley are fed, happy and tucked in!' : 'Next up · ' + tasks[step]}</p>`
    }
    ${
      sleeping
        ? `<button class="gold" data-family="use" data-icon="sun">Wake up</button>
      ${skip ? '<button class="blue" data-family="calendar" data-icon="moon">Sleep until morning</button>' : '<p>Wake up together at dawn or get up early.</p>'}`
        : `<div class="plans">
      <button class="pink" data-family="picnic" data-icon="berry">Snack time</button>
      <button class="green" data-family="disco" data-icon="music">Family disco</button>
    </div>
    ${p.camp ? '<button class="blue" data-family="lightsOut" data-icon="moon">Lights out</button>' : '<button id="invite" class="blue" data-icon="moon">Sleepover</button>'}
    ${!inDen(p) ? '<button class="cream" data-family="den" data-icon="house">Family room</button>' : ''}
    ${p.camp ? '<button class="cream" data-family="endCamp">End sleepover</button>' : ''}
    ${clock.due && p.camp ? '<p>Remember school before the last bell!</p>' : ''}`
    }`,
  )
  paintFaces()
  if ($('#invite')) $('#invite').onclick = () => familyMenu(session, p, show, travel, true)
  for (const button of document.querySelectorAll('[data-family]'))
    button.onclick = () => {
      const action = button.dataset.family
      travel(action, action === 'calendar' ? 'tomorrow' : undefined)
    }
}
