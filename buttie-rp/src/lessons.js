import { t } from './language.js'
import {
  activities,
  subjects,
  answer,
  earned,
  graduated,
  schoolKey,
  readWork,
  reportCard,
} from './schoolwork.js'
import { askFamily, question as careQuestion } from './familyMenu.js'
import { fridayDesk } from './friday.js'
import { icon } from './icons.js'
import { clubDesk } from './clubDesk.js'
import { challenges } from './challenges.js'
import { challengeDesk } from './challengeDesk.js'
import { classmates, morningBreak } from './classGames.js'
import { portrait } from './portraits.js'
import { clubs } from './clubs.js'
import { play, speakLine } from './sound.js'
import { artDesk, musicDesk } from './creative.js'

const colors = ['gold', 'blue', 'green']
const $ = (q) => document.querySelector(q)

const welcome = "Okay class, we've got some new characters."
export function welcomeClass() {
  speakLine({ speaker: 'Mrs. Key', text: welcome })
  return welcome
}
export function startLessons({
  show,
  close,
  story,
  yard,
  name,
  cheer,
  remote,
  twin,
  day,
  time,
  artClass,
  roster,
  progress,
  care,
  run,
  work: attend,
  status,
  friday,
}) {
  const scores = readWork(localStorage.getItem(schoolKey))
  let fridayOpen = friday()
  const rollKey = 'buttie-school-roster'
  let greeting = !remote && localStorage.getItem(rollKey) !== roster
  if (greeting) {
    welcomeClass()
    localStorage.setItem(rollKey, roster)
  }
  let refresh
  const deskIds = Object.keys(challenges)
  const challengeIds = remote ? deskIds : [...deskIds, 'race', 'bubbles']
  function challengeLink() {
    const grades = reportCard(scores, localStorage)
    const stamps = challengeIds.filter((id) => grades.includes(activities[id].name)).length
    return `<button id="challenges" class="gold" data-icon="flag">Challenges · ${stamps}/${challengeIds.length}</button>`
  }
  function challengeMenu() {
    sheet(
      'Challenges',
      `<p>${remote ? 'Visit Forest School for Ribbon race and Bubble pop!' : 'Earn an A+ for each challenge. Play again for new puzzles!'}</p>
      <div class="answers subjects ${remote ? 'homePuzzles' : ''}">${challengeIds.map((id, i) => tile(id, ['blue', 'pink', 'gold', 'green'][i % 4])).join('')}</div>
      <div class="classLinks"><button id="report" class="cream">Subjects</button>
      <button id="clubs" class="blue">More activities</button></div>`,
    )
    for (const id of deskIds)
      $('#' + id).onclick = () => challengeDesk(id, desk(id), challengeMenu, attend, cheer)
    if (!remote) for (const id of ['race', 'bubbles']) $('#' + id).onclick = () => run(id)
    $('#clubs').onclick = more
    $('#report').onclick = report
  }
  function classList() {
    sheet(
      'Class list',
      `<div id="classList">${classmates
        .map((name) => `<div><canvas width="112" height="112"></canvas>${name}<small></small></div>`)
        .join('')}</div>
      <div class="classLinks"><button id="clubs" class="blue">More activities</button>
      <button id="report" class="cream">Subjects</button></div>`,
    )
    const list = [...document.querySelectorAll('#classList div')]
    list.forEach((card, i) => portrait(card.firstElementChild.getContext('2d'), classmates[i], 56, 56, 102))
    let previous
    refresh = () => {
      const away = morningBreak(time())
      const absent = away?.child ?? -1
      if (absent === previous) return
      previous = absent
      list.forEach((card, i) => {
        const name = classmates[i]
        const family = name === artClass.character ? 'That’s you!' : name === twin ? 'Your twin' : ''
        card.classList.toggle('away', !family && i === absent)
        card.lastElementChild.textContent = t(
          family || (i === absent ? 'Time out · ' + away.reason : 'Ready to play'),
        )
      })
    }
    refresh()
    $('#report').onclick = report
    $('#clubs').onclick = more
  }
  function more() {
    const ids = Object.keys(clubs)
    const offset = day() % ids.length
    const order = ids.slice(offset).concat(ids.slice(0, offset))
    sheet(
      'Mrs. Key’s club',
      `<p>Today’s pick · ${clubs[order[0]].name}</p>
      <div class="answers subjects">${order.map((id, i) => tile(id, colors[i % 3])).join('')}${remote ? '' : tile('mail', 'pink')}</div>
      <div class="classLinks"><button id="report" class="cream">Subjects</button>
      ${challengeLink()}${remote ? '' : '<button id="roll" class="green">Class list</button>'}</div>`,
    )
    $('#challenges').onclick = challengeMenu
    if (!remote) $('#roll').onclick = classList
    for (const id of ids) $('#' + id).onclick = () => clubDesk(id, day(), desk(id), more, attend, cheer)
    if (!remote) $('#mail').onclick = () => run('mail')
    $('#report').onclick = report
  }
  function sheet(title, body, lesson = '') {
    refresh = undefined
    const roll =
      remote || artClass.local ? '' : '<div id="schoolPlayers" aria-label="Players at school" hidden></div>'
    show(title, '<div id="lessons"><div id="register" role="status"></div>' + roll + body + '</div>')
    $('#lessons').dataset.lesson = lesson
    status()
  }
  const desk = (key) => (title, body) => sheet(title, body, key)
  function tile(id, color) {
    const { name, icon, goal } = activities[id]
    const done = reportCard(scores, localStorage).includes(name)
    return `<button id="${id === 'tag' ? 'classRun' : id}" class="${color}" data-icon="${icon}">${name}<span class="${done ? 'grade' : ''}">${done ? 'A+' : goal}</span></button>`
  }
  function specials() {
    sheet(
      'Friday fun!',
      `
      <p>${remote ? 'Play with ' + twin + ' at home. Go to school for Rainbow Rush!' : 'Play a game with ' + twin + ' or race with the whole class!'}</p>
      <div class="answers subjects ${remote ? 'fridayHome' : ''}">
        ${tile('pairs', 'blue')}${tile('cakes', 'pink')}${remote ? '' : tile('rush', 'gold')}
      </div>
      <div class="classLinks"><button id="report" class="cream">Subjects</button></div>`,
    )
    for (const id of ['pairs', 'cakes']) {
      $('#' + id).onclick = () => fridayDesk(id, desk(id), specials, attend, cheer)
    }
    if (!remote) $('#rush').onclick = () => run('rush')
    $('#report').onclick = report
  }
  function report() {
    const grades = reportCard(scores, localStorage)
    sheet(
      remote ? 'Remote learning' : 'Forest School',
      `
      ${remote ? '' : `<div id="teacher" role="status">${icon('mrsKey')}<span><b>Mrs. Key</b> ${greeting ? welcome : 'Welcome back! Try ' + clubs[Object.keys(clubs)[day() % Object.keys(clubs).length]].name + ' today.'}</span><button class="pink" id="helpers">${progress === undefined ? 'Help out' : progress < 3 ? 'Twins · ' + progress + '/3' : 'Help again'}</button></div>`}
      <div class="classLinks">${challengeLink()}${
        friday()
          ? '<button id="fridayFun" class="pink" data-icon="party">Friday fun!</button>'
          : `<p>${grades.length >= 3 ? grades.length + ' A+ grades!' : 'Earn 3 A+ grades for a certificate!'}</p>`
      }</div>
      <div class="answers subjects">
      ${subjects.map(({ name, icon, work }, i) => `<button data-subject="${i}" class="${colors[i]}" data-icon="${icon}">${name}<span class="${earned(scores, i) ? 'grade' : ''}">${earned(scores, i) ? 'A+' : scores[i] + ' / ' + work.length}</span></button>`).join('')}
      ${tile('art', 'pink')}
      ${tile('music', 'green')}
      <button class="cream" id="replay" data-icon="play">Story<span>Watch again</span></button>
      ${remote ? '' : tile('tag', 'blue') + tile('hunt', 'gold') + tile('dance', 'pink')}
      </div>
      <div class="classLinks">
      <button id="clubs" class="blue" data-icon="star">More activities</button>
      ${grades.length >= 3 ? '<button class="pink" id="diploma" data-icon="star">Certificate</button>' : ''}
      ${remote ? '<button class="green" id="backPlay" data-icon="blocks">Playroom</button>' : '<button class="cream" id="yard" data-icon="bell">Schoolyard</button>'}
      </div>`,
    )
    for (const button of document.querySelectorAll('[data-subject]')) {
      const i = Number(button.dataset.subject)
      button.onclick = () => (earned(scores, i) ? stamp(i) : question(i))
    }
    if (!remote) {
      if (progress === undefined)
        $('#teacher span').insertAdjacentHTML('beforeend', `<small>${t(careQuestion)}</small>`)
      $('#helpers').onclick = () => {
        if (progress < 3) return care('den')
        askFamily(sheet, report, () => care('volunteer'), progress)
      }
    }
    greeting = false
    $('#clubs').onclick = more
    $('#challenges').onclick = challengeMenu
    if ($('#fridayFun')) $('#fridayFun').onclick = specials
    if ($('#diploma')) $('#diploma').onclick = certificate
    $('#replay').onclick = story
    $('#art').onclick = () => {
      refresh = artDesk(desk('art'), report, attend, artClass, () => classmates[morningBreak(time())?.child])
    }
    $('#music').onclick = () => musicDesk(desk('music'), report, attend)
    if (remote) $('#backPlay').onclick = close
    else {
      for (const mode of ['tag', 'hunt', 'dance']) {
        const button = mode === 'tag' ? $('#classRun') : $('#' + mode)
        button.onclick = () => run(mode)
      }
      $('#yard').onclick = yard
    }
  }

  function question(i, progress = scores) {
    const { work, name } = subjects[i]
    const [prompt, picture, answers, , hint, sentence] = work[progress[i]]
    const drawing = picture
      .split(' ')
      .map((item) => (item === '+' ? '+' : icon(item)))
      .join('')
    sheet(
      name + ' · ' + (progress[i] + 1) + ' of ' + work.length,
      `
      <div class="question"><div class="drawing">${drawing}</div>
      <div>${prompt}${sentence ? '<br>' + sentence : ''}</div></div>
      <div class="answers">${answers.map((value, j) => `<button data-answer="${j}" class="${colors[j]}">${value}</button>`).join('')}</div>
      <div class="classLinks"><button id="report" class="cream">Subjects</button>
      <p id="hint" role="status">${twin} is thinking too!</p></div>`,
      name,
    )
    $('#report').onclick = report
    for (const option of document.querySelectorAll('[data-answer]')) {
      option.onclick = () => {
        attend('question')
        if (!answer(progress, i, answers[Number(option.dataset.answer)])) {
          $('#hint').textContent = t(hint)
          option.className = 'cream retry'
          play('pass')
          return
        }
        scores[i] = Math.max(scores[i], progress[i])
        localStorage.setItem(schoolKey, JSON.stringify(scores))
        cheer()
        if (earned(progress, i)) {
          play('awaken')
          return stamp(i)
        }
        play('made')
        question(i, progress)
        $('#hint').textContent = t('That’s right! ' + progress[i] + ' of ' + work.length + ' solved.')
      }
    }
  }

  function stamp(i) {
    const subject = subjects[i]
    sheet(
      subject.name + ' complete!',
      `
      <div class="award"><strong>A+</strong><span>All ${subject.work.length} answers correct!</span></div>
      <div class="classLinks"><button id="continue" class="gold" data-icon="star">${graduated(scores, localStorage) ? 'Get certificate' : 'Choose a subject'}</button>
      <button class="cream" id="practise">Practise again</button></div>`,
    )
    $('#continue').onclick = graduated(scores, localStorage) ? certificate : report
    // Keep an earned stamp on disk while practising, even if the player leaves early.
    $('#practise').onclick = () =>
      question(
        i,
        subjects.map(() => 0),
      )
  }
  function certificate() {
    cheer()
    play('awaken')
    sheet(
      'Forest School graduate',
      `
      <div id="certificate">${icon('star')}<strong></strong>${icon('star')}</div>
      <div id="honours">${reportCard(scores, localStorage)
        .map((name) => `<span>${name} <b>A+</b></span>`)
        .join('')}</div>
      <div class="classLinks"><button id="dismiss" class="gold">School’s out!</button>
      <button id="report" class="cream">Subjects</button></div>`,
    )
    $('#certificate strong').textContent = name + ' & ' + twin
    $('#dismiss').onclick = close
    $('#report').onclick = report
  }
  report()
  // The multiplayer village clock keeps going while a desk is open.
  return () => {
    refresh?.()
    if (fridayOpen === friday()) return
    fridayOpen = friday()
    if ($('#lessons .subjects') || $('#fridayActivity')) report()
  }
}
