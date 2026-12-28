import { t } from './language.js'
import { challenges, challengeRound, directions, paint, walk } from './challenges.js'
import { icon } from './icons.js'
import { saveGrade } from './schoolwork.js'
import { play } from './sound.js'

const $ = (q) => document.querySelector(q)

function clockFace(hour, minute) {
  const numbers = Array.from({ length: 12 }, (_, i) => {
    const angle = (i * Math.PI) / 6
    return `<text x="${60 + 42 * Math.sin(angle)}" y="${60 - 42 * Math.cos(angle)}">${i || 12}</text>`
  }).join('')
  return `<svg class="clockFace" role="img" aria-label="Short hand at ${hour}, long hand at ${minute / 5 || 12}" viewBox="0 0 120 120">
    <circle cx="60" cy="60" r="57" stroke="#48223f" stroke-width="3" fill="#ffca4b"/>
    <circle cx="60" cy="60" r="51" fill="#fffbed"/>
    <g fill="#48223f" text-anchor="middle" dominant-baseline="central">${numbers}</g>
    <g stroke-linecap="round">
      <path d="M60 60V38" stroke="#48223f" stroke-width="6" transform="rotate(${hour * 30 + minute / 2} 60 60)"/>
      <path d="M60 60V27" stroke="#ec4670" stroke-width="3.5" transform="rotate(${minute * 6} 60 60)"/>
    </g><circle cx="60" cy="60" r="4" fill="#48223f"/></svg>`
}
const swatch = (name) => `<i class="swatch" style="background:${paint[name]}"></i>${name}`

export function challengeDesk(id, sheet, back, attend, cheer) {
  const { name } = challenges[id]
  let seed = Math.floor(Math.random() * 120)
  const exit = '<button class="cream" id="challenges">Challenges</button>'
  function round(index) {
    const puzzle = challengeRound(id, seed, index)
    const { choices, answer } = puzzle
    for (let i = (choices?.length ?? 0) - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[choices[i], choices[j]] = [choices[j], choices[i]]
    }
    function draw(prompt, board, buttons) {
      sheet(
        name + ' · ' + (index + 1) + ' of 3',
        `<div class="clubTask" id="puzzle">
          <strong>${prompt}</strong>${board}
          <div class="clubChoices">${buttons}</div>
          <p id="clubHint" role="status"></p></div>
        <div class="classLinks">${exit}</div>`,
      )
      $('#challenges').onclick = back
    }
    function retry(hint) {
      $('#clubHint').textContent = t(hint)
      play('pass')
    }
    function solved() {
      cheer()
      if (index < 2) {
        play('made')
        return round(index + 1)
      }
      saveGrade(id)
      play('awaken')
      sheet(
        name,
        `<div class="award"><strong>A+</strong><span>Three challenges solved!</span></div>
        <div class="classLinks">${exit}<button class="gold" id="again">Play again</button></div>`,
      )
      $('#challenges').onclick = back
      $('#again').onclick = () => {
        // Shift by 1–4 so the next set always starts on a different puzzle.
        seed += 1 + Math.floor(Math.random() * 4)
        round(0)
      }
    }
    function choose(prompt, board, render, pick) {
      draw(
        prompt,
        board,
        choices
          .map(
            (value, i) =>
              `<button class="${id === 'mix' ? 'cream' : ['gold', 'blue', 'pink', 'green'][i]}" data-choice="${value}" aria-label="${value}">${render(value)}</button>`,
          )
          .join(''),
      )
      for (const button of document.querySelectorAll('[data-choice]')) {
        button.onclick = () => {
          attend(id)
          pick(button.dataset.choice, button)
        }
      }
    }
    if (id === 'tellTime') {
      choose('What time is it?', clockFace(puzzle.hour, puzzle.minute), String, (value) =>
        value === answer
          ? solved()
          : retry('The short hand tells the hour. Count in fives for the long hand.'),
      )
    }
    if (id === 'mix') {
      let first
      choose(
        'Pick two paints to make…',
        `<div class="colourTarget">${swatch(puzzle.target)}</div>`,
        swatch,
        (value, button) => {
          if (!first) {
            button.setAttribute('aria-pressed', 'true')
            first = button
            $('#clubHint').textContent = t(value) + ' + …'
            play('note0')
            return
          }
          if (button !== first && answer.includes(first.dataset.choice) && answer.includes(value))
            return solved()
          const same = button === first
          first.setAttribute('aria-pressed', 'false')
          first = null
          if (same) $('#clubHint').textContent = ''
          else retry('Try starting with ' + answer[0].toLowerCase() + ' paint.')
        },
      )
    }
    if (id === 'memory') {
      const tray = (items) =>
        `<div class="toyTray drawing">${items.map((item) => `<span aria-label="${item}">${icon(item)}</span>`).join('')}</div>`
      draw('Remember these toys!', tray(puzzle.tray), '<button class="gold" id="hideToy">I’m ready!</button>')
      $('#hideToy').onclick = () => {
        play('pass')
        choose('Which toy is missing?', tray(puzzle.tray.filter((item) => item !== answer)), icon, (value) =>
          value === answer ? solved() : retry('That one wasn’t on the tray. Try again!'),
        )
      }
    }
    if (id === 'maze') {
      const { cells, start, goal } = puzzle
      let pos = start
      draw(
        'Guide your plush to the star!',
        '<div class="forestMaze"></div>',
        Object.entries(directions)
          .map(
            ([key, [, , arrow]]) =>
              `<button class="gold" data-move="${key}" aria-label="${key}">${arrow}</button>`,
          )
          .join(''),
      )
      function paintMap() {
        $('.forestMaze').innerHTML = cells
          .map(
            (cell, i) =>
              `<span class="${i === pos ? 'here' : cell === '#' ? 'tree' : ''}">${i === pos ? icon('plush') : i === goal ? icon('star') : cell === '#' ? icon('trees') : ''}</span>`,
          )
          .join('')
      }
      paintMap()
      for (const button of document.querySelectorAll('[data-move]'))
        button.onclick = () => {
          attend(id)
          const next = walk(cells, pos, button.dataset.move)
          if (next === pos) return retry('Stay on the path and go around the trees.')
          if (next === goal) return solved()
          pos = next
          paintMap()
          $('#clubHint').textContent = ''
          play('note' + (pos % 4))
        }
    }
  }
  round(0)
}
