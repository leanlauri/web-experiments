import { playerMenu } from './socialMenu.js'
import { familyMenu } from './familyMenu.js'
import { neighbours } from './house.js'
import { seasons, nextDay } from './daylight.js'
import { schoolStatus } from './attendance.js'
import { forecast, countries, stars, starCount } from './travel.js'

const colors = ['gold', 'blue', 'green', 'pink']
const seasonIcons = ['blossom', 'sun', 'trees', 'snow']
export function plans(s, p, modal, travel, choice) {
  if (s.frame.social?.party || s.frame.social?.invite) return playerMenu(s, modal, travel)
  const { time, players } = s.frame
  const date = schoolStatus(p, time)
  const { free, season, halfTerm, day } = date
  const canAdvance = s.local || (s.code && players.length === 1)
  const heading = season + ' · ' + date.name + (halfTerm ? ' · Half-term' : date.weekend ? ' · Weekend' : '')
  const $ = (selector) => document.querySelector(selector)
  function show(title, html) {
    modal(title, html)
    for (const b of document.querySelectorAll('#content [data-go]')) {
      b.onclick = () =>
        travel(
          b.dataset.go,
          b.dataset.kind,
          b.dataset.friend === undefined ? undefined : Number(b.dataset.friend),
        )
    }
    if ($('#invitePlayers')) $('#invitePlayers').onclick = () => playerMenu(s, modal, travel)
    if ($('#planCamp')) $('#planCamp').onclick = () => familyMenu(s, p, modal, travel, true)
    if ($('#familyFun')) $('#familyFun').onclick = () => familyMenu(s, p, modal, travel)
    if ($('#allFriends')) $('#allFriends').onclick = friends
    if ($('#calendar')) $('#calendar').onclick = dates
  }
  const family = `<div class="plans"><button class="pink" id="familyFun" data-icon="heart">Family fun</button><button class="blue" id="planCamp" data-icon="moon">Sleepover</button></div>`
  const back = '<button class="cream" id="allFriends" data-icon="heart">Friends &amp; trips</button>'
  const calendar = '<button class="cream" id="calendar" data-icon="calendar">Calendar</button>'
  function friends() {
    show(
      'Friends & trips',
      `
      <strong class="season">${heading}</strong>
      ${s.local ? '' : '<button class="green" id="invitePlayers" data-icon="party">Invite a player</button>'}
      ${family}
      <p>${free ? 'Pick a friend for a playdate or sleepover!' : 'Visit a friend or host a family sleepover today.'}</p>
      <div class="plans">${neighbours.map(({ name }, i) => `<button class="${colors[i]}" data-host="${i}" data-icon="house">${name}</button>`).join('')}</div>
      ${halfTerm ? '<button class="gold" id="trips" data-icon="plane">Go on holiday</button>' : '<p>Travel to Finland or Spain during half-term.</p>'}
      ${calendar}`,
    )
    for (const button of document.querySelectorAll('[data-host]'))
      button.onclick = () => house(Number(button.dataset.host))
    if ($('#trips')) $('#trips').onclick = trips
  }
  function house(i) {
    const { name } = neighbours[i]
    const here = p.visit === i
    const party = here && ['playdate', 'sleepover'].includes(p.visitKind)
    const sleepover = here && p.visitKind === 'sleepover'
    const sleeping = sleepover && p.activity === 'sleep'
    show(
      name + '’s house',
      `
      <strong class="season">${heading}</strong>
      ${
        here
          ? ''
          : `<button class="cream" data-icon="house" data-go="porch" data-friend="${i}">Find house</button>
        <button class="green" data-go="visit" data-friend="${i}" data-icon="heart">Visit ${name}</button>`
      }
      ${
        free
          ? `
        ${
          party
            ? '<button class="pink" data-go="party" data-icon="music">Dance together</button>'
            : `<button class="pink" data-go="playdate" data-friend="${i}" data-icon="blocks">Playdate</button>`
        }
        ${
          sleepover
            ? sleeping
              ? canAdvance
                ? '<button class="gold" data-go="calendar" data-kind="tomorrow" data-icon="sun">Sleep until morning</button>'
                : '<p>Wake up together at dawn, or move to get up early.</p>'
              : '<button class="blue" data-go="bedtime" data-icon="moon">Lights out</button>'
            : `<button class="blue" data-go="sleepover" data-friend="${i}" data-icon="moon">Sleepover</button>`
        }
        <p>${sleepover ? 'Play together, then choose Lights out to snuggle up for the night.' : 'The playroom has a train, books, a tent and lots of toys!'}</p>`
          : '<p>Visit to start a family sleepover here. Playdates are on weekends and half-terms.</p>'
      }
      ${here && !free ? family : ''}
      ${back}`,
    )
  }
  function dates() {
    const daysLeft = 14 - (day % 14)
    show(
      'Calendar',
      `
      <strong class="season">${heading}</strong>
      <p>${halfTerm ? `${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} of half-term left, including today.` : `Half-term starts in ${9 - (day % 14)} ${day % 14 === 8 ? 'day' : 'days'}.`} Each season lasts two weeks.</p>
      ${
        !canAdvance
          ? '<p>Everyone shares the calendar. To skip ahead, use Local Practise or a Private Server before inviting friends.</p>'
          : date.due
            ? '<p>Try one school activity today to unlock the calendar shortcuts.</p><button class="green" data-go="remote" data-icon="book">Remote learning</button>'
            : `<p>Jump ahead to a new morning in the village.</p>
        <div class="plans">
          <button class="cream" data-go="calendar" data-kind="tomorrow" data-icon="sun">Tomorrow</button>
          <button class="gold" data-go="calendar" data-kind="weekend" data-icon="party">Saturday</button>
        </div>
        <strong>Choose a half-term</strong>
        <div class="plans">${seasons
          .map((name, i) => {
            const wait = nextDay(day, name) - day
            return `<button class="${['pink', 'green', 'gold', 'blue'][i]}" data-go="calendar" data-kind="${name}" data-icon="${seasonIcons[i]}">${name}<small>${wait === 1 ? 'Tomorrow' : 'In ' + wait + ' days'}</small></button>`
          })
          .join('')}</div>`
      }
      ${back}`,
    )
  }
  function trips() {
    show(
      'Go on holiday',
      `<strong class="season">${heading}</strong>
       <p>Collect five gold stars with your twin. You’ll come home when half-term ends.</p>
       ${countries
         .map((name, i) => {
           const { weather, snow } = forecast(name, time)
           return `<button class="${i ? 'gold' : 'blue'} flight" data-go="holiday" data-kind="${name}" data-icon="${i ? 'sun' : snow !== undefined ? 'snow' : 'pond'}">${name}<small>${weather}</small></button>`
         })
         .join('')}
       <p>Check back each winter morning for a new snow forecast in Finland.</p>
       ${back}`,
    )
  }
  if (p.trip) {
    const { weather, prize } = forecast(p.trip, time)
    const n = starCount(p)
    return show(
      p.trip,
      `<strong class="season">${season} · ${weather}</strong>
       <p>${n === stars.length ? `You found all five stars! Look for your ${prize} by the water.` : `Run through the gold stars to make a ${prize}. You have ${n} of ${stars.length}!`}</p>
       <button class="green" data-go="village" data-icon="house">Back to village</button>`,
    )
  }
  if (choice !== undefined) house(choice)
  else friends()
}
