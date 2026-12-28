import { t } from './language.js'
import { icon } from './icons.js'
import { activities, saveGrade } from './schoolwork.js'
import { play } from './sound.js'

const $ = (q) => document.querySelector(q)

function shuffle(items) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[items[i], items[j]] = [items[j], items[i]]
  }
  return items
}

export function fridayDesk(id, sheet, back, attend, cheer) {
  const name = activities[id].name
  function show(body) {
    sheet(
      name,
      `<div id="fridayActivity">${body}
      <div class="classLinks"><button id="specials" class="cream">Friday fun!</button>
      <button id="again" class="gold" hidden>Play again</button></div></div>`,
    )
    $('#specials').onclick = back
    $('#again').onclick = () => fridayDesk(id, sheet, back, attend, cheer)
  }
  function finish() {
    saveGrade(id)
    cheer()
    play('awaken')
    $('#fridayHint').textContent = t(name + ' A+! Well done!')
    $('#again').hidden = false
    $('#again').focus()
  }
  if (id === 'pairs') twinPairs(show, attend, finish)
  else cupcakeClub(show, attend, finish)
}

function twinPairs(show, attend, finish) {
  const toys = ['plush', 'butterfly', 'duck', 'taco']
  const deck = shuffle([...toys, ...toys])
  show(`<p id="fridayHint" role="status">Turn over two cards. Find all 4 pairs!</p>
    <div class="pairGrid">${deck.map((_, i) => `<button class="blue" aria-label="Card ${i + 1}">?</button>`).join('')}</div>`)
  const cards = [...document.querySelectorAll('.pairGrid button')]
  const hint = $('#fridayHint')
  let first = null
  let matches = 0
  let waiting = false
  function turn(i, open) {
    const card = cards[i]
    card.className = open ? 'cream' : 'blue'
    card.innerHTML = open ? icon(deck[i]) : '?'
    card.setAttribute('aria-label', t('Card ' + (i + 1) + (open ? ', ' + deck[i] : '')))
  }
  cards.forEach((card, i) => {
    card.onclick = () => {
      if (waiting || first === i || card.hasAttribute('aria-disabled')) return
      turn(i, true)
      if (first === null) {
        first = i
        play('note0')
        return
      }
      const other = first
      first = null
      attend('pairs')
      if (deck[other] !== deck[i]) {
        play('pass')
        waiting = true
        hint.textContent = t('Try again! You’ve found ' + matches + ' of 4 pairs.')
        setTimeout(() => {
          turn(i, false)
          turn(other, false)
          waiting = false
        }, 850)
        return
      }
      for (const match of [card, cards[other]]) {
        match.className = 'green'
        match.setAttribute('aria-disabled', 'true')
      }
      matches++
      if (matches === 4) return finish()
      hint.textContent = t('Twins! You’ve found ' + matches + ' of 4 pairs.')
      play('made')
    }
  })
}

const icing = { pink: '#ff9bc4', sky: '#80dfff', mint: '#84edb8' }
const toppings = ['heart', 'star', 'berry']
function cupcakeClub(show, attend, finish) {
  const orders = shuffle(['Zip', 'William', 'Ferrandina'])
  const colours = shuffle(Object.keys(icing))
  const treats = shuffle([...toppings])
  let served = 0
  let colour, treat
  show(`<p id="fridayHint" role="status"></p>
    <div id="bakery">
    <div id="cupcake" aria-hidden="true">
      <svg viewBox="0 0 100 100">
        <path fill="#ffc650" d="M12 57h76l-9 37Q50 99 21 94Z"/>
        <path fill="none" stroke="#dd8826" d="m31 66 4 22m15-22v23m19-23-4 22"/>
        <path id="frosting" d="M11 62Q1 49 19 43Q16 32 32 30Q50 7 68 30Q84 32 81 43Q99 49 89 62Q81 70 70 61Q60 71 50 61Q39 71 30 61Q18 71 11 62Z"/>
        <path fill="none" stroke="white" d="M27 44q13-7 27-4"/>
      </svg><div id="topper"></div>
    </div>
    <div class="answers" role="group" aria-label="Icing">
    ${Object.keys(icing)
      .map(
        (c, i) =>
          `<button class="${['pink', 'blue', 'green'][i]}" data-icing="${c}">${c[0].toUpperCase() + c.slice(1)}</button>`,
      )
      .join('')}
    </div>
    <div class="answers" role="group" aria-label="Topping">
    ${toppings.map((t) => `<button class="cream" data-icon="${t}" aria-label="${t}"></button>`).join('')}
    </div></div>
    <div class="classLinks"><button id="serve" class="gold"></button></div>`)
  const bakery = $('#bakery')
  const serve = $('#serve')
  const hint = $('#fridayHint')
  function refresh() {
    $('#frosting').setAttribute('fill', icing[colour] || '#fffbed')
    $('#topper').innerHTML = treat ? icon(treat) : ''
    for (const button of bakery.querySelectorAll('button')) {
      const { icing, icon } = button.dataset
      button.setAttribute('aria-pressed', icing ? icing === colour : icon === treat)
    }
    hint.textContent = t(`${orders[served]} wants ${colours[served]} icing and a ${treats[served]}!`)
    serve.textContent = t('Serve cupcake ' + (served + 1) + ' of 3')
  }
  for (const button of bakery.querySelectorAll('button')) {
    button.onclick = () => {
      if (button.dataset.icing) colour = button.dataset.icing
      else treat = button.dataset.icon
      play('note1')
      refresh()
    }
  }
  serve.onclick = () => {
    if (!colour || !treat) {
      hint.textContent = t('Choose an icing and a topping first!')
      return
    }
    attend('cakes')
    if (colour !== colours[served] || treat !== treats[served]) {
      play('pass')
      const fix = colour !== colours[served] ? colours[served] + ' icing' : 'a ' + treats[served]
      hint.textContent = t('Nearly! Try ' + fix + ' for ' + orders[served] + '.')
      return
    }
    served++
    if (served === orders.length) {
      serve.hidden = true
      for (const button of bakery.querySelectorAll('button')) button.disabled = true
      return finish()
    }
    colour = treat = undefined
    play('made')
    refresh()
  }
  refresh()
}
