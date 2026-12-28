import { t, language } from './language.js'
import { clubs, clubRound } from './clubs.js'
import { saveGrade } from './schoolwork.js'
import { play } from './sound.js'
import { icon } from './icons.js'
const $ = (q) => document.querySelector(q)

export function clubDesk(id, day, sheet, back, attend, cheer) {
  const { name } = clubs[id]
  const seed = day * 3 + Math.floor(Math.random() * 15)
  function round(index) {
    const task = clubRound(id, seed, index)
    if (id === 'spelling' && language !== 'en') {
      const word = t(task.pictures[0]).toLocaleUpperCase(language === 'el' ? 'el' : 'fi')
      task.answer = [...word]
      task.choices = [...new Set(word + (language === 'el' ? 'ΞΖ' : 'XZ'))]
      task.hint = 'Try spelling ' + word + '.'
    }
    const { pictures = [], prompt, choices, answer, target, hint } = task
    for (let i = choices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[choices[i], choices[j]] = [choices[j], choices[i]]
    }
    const picture = id === 'patterns'
    sheet(
      name + ' · ' + (index + 1) + ' of 3',
      `<div class="clubTask">
       <div class="drawing">${pictures.map(icon).join('')}${picture ? ' ?' : ''}</div>
       <strong>${prompt}</strong><div id="trailAnswer" aria-live="polite"></div>
       <div class="clubChoices">${choices.map((v, i) => `<button data-pick="${i}" class="${['gold', 'pink', 'green', 'blue'][i % 4]}" aria-label="${v}">${picture ? icon(v) : target ? v + ' ★' : v}</button>`).join('')}</div>
       <p id="clubHint" role="status"></p></div>
       <div class="classLinks"><button id="clubs" class="cream">More activities</button></div>`,
    )
    $('#clubs').onclick = back
    let paid = 0
    const steps = []
    const progress = () => {
      $('#trailAnswer').textContent = target
        ? '★ ' + paid + ' / ' + target
        : steps
            .map(t)
            .concat(Array(answer.length - steps.length).fill('＿'))
            .join(' ')
    }
    progress()
    for (const button of document.querySelectorAll('[data-pick]'))
      button.onclick = () => {
        attend(id)
        const value = choices[Number(button.dataset.pick)]
        if (target ? paid + value > target : value !== answer[steps.length]) {
          if (target) paid = 0
          progress()
          $('#clubHint').textContent = t(hint)
          play('pass')
          return
        }
        $('#clubHint').textContent = ''
        if (target) paid += value
        else steps.push(value)
        progress()
        play('note' + (steps.length % 4))
        if (target ? paid < target : steps.length < answer.length) return
        cheer()
        if (index < 2) return round(index + 1)
        saveGrade(id)
        play('awaken')
        sheet(
          name,
          `<div class="award"><strong>A+</strong><span>Three challenges solved!</span></div>
      <div class="classLinks"><button class="gold" id="clubs">More activities</button><button class="cream" id="again">Play again</button></div>`,
        )
        $('#clubs').onclick = back
        $('#again').onclick = () => clubDesk(id, day, sheet, back, attend, cheer)
      }
  }
  round(0)
}
