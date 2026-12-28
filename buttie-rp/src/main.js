import './style.css'
import { languages, language, languageKey, setLanguage, t, labelsFor } from './language.js'
import { twinName, tasks } from './family.js'
import { familyMenu } from './familyMenu.js'
import { countdown, daylight, isFriday } from './daylight.js'
import { schoolStatus, schoolYaw } from './attendance.js'
import { classMessage } from './classHud.js'
import { atSchool, trails, outside } from './trails.js'
import { startLessons, welcomeClass } from './lessons.js'
import { surroundings, activity } from './outdoors.js'
import { drawMap } from './trailMap.js'
import { controls, readController, controllerHelp, usingController, focusMenu } from './controller.js'
import { accessories, hats, nickname, defaultName, homeLabel } from './profile.js'
import { stories, boxes, projects } from './play.js'
import { rooms, neighbours, interaction, foods } from './house.js'
import { partyLimit } from './gatherings.js'
import { schoolRoll, updateVisits, partyName } from './socialMenu.js'
import { plans } from './plans.js'
import { starCount, stars, forecast } from './travel.js'
import { addIcons, icon } from './icons.js'
import { advanceSchool, schoolLine, schoolDuration, creditAt, wakeAt } from './schoolStory.js'
import { play, muted, toggleMute, speakLine, linePlaying, stopLine } from './sound.js'
import { connectVillage, takeVisit } from './multiplayer.js'
import { lastGame, restoreLocal, saveGame, saveKey } from './save.js'
import { Game, characters, smelly, step } from './village.js'
import { createPlayAnalytics } from './playAnalytics.js'
import { playContext, sampleMs } from './metrics.js'

const $ = (selector) => document.querySelector(selector)
const dialog = $('dialog'),
  content = $('#content'),
  world = $('#world'),
  hud = $('#hud'),
  titles = $('#titles')
const actions = [...document.querySelectorAll('[data-action]')]
const keys = new Set()
const savedCharacter = localStorage.getItem('buttie-character')?.replace(/^Ferendina$/, 'Ferrandina')
const savedHat = localStorage.getItem('buttie-hat-style')
const savedAccessory = localStorage.getItem('buttie-accessory')
const outfit = {
  nickname: nickname(localStorage.getItem('buttie-name')),
  hatStyle: hats.includes(savedHat) ? savedHat : hats[0],
  accessory: accessories.includes(savedAccessory) ? savedAccessory : accessories[0],
  character: characters.includes(savedCharacter) ? savedCharacter : characters[0],
  hat: localStorage.getItem('buttie-hat') === 'yes',
}
let session, view, tipTimer, sequence
const analytics = createPlayAnalytics()
const pauseAnalytics = () => analytics.stop(performance.now())
setInterval(analytics.backgroundFlush, sampleMs)
window.addEventListener('online', analytics.backgroundFlush)
window.addEventListener('blur', pauseAnalytics)
window.addEventListener('pagehide', pauseAnalytics)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pauseAnalytics()
})
let yaw = 0,
  pitch = 0,
  drag,
  stickX = 0,
  stickY = 0
setLanguage(localStorage.getItem(languageKey))
addIcons(document)
const pageLabels = labelsFor(document.querySelector('main'))
function applyLanguage() {
  pageLabels()
  $('#language span').textContent = languages[language]
  $('#language').setAttribute('aria-label', t('Language') + ' · ' + languages[language])
  audioButton()
  refreshContinue()
  syncScreen()
  if (session?.ready) {
    world.setAttribute('aria-label', t('Playing as ' + pupil().character))
    session.seconds = undefined
    $('#code').textContent = t('Room ' + session.code + ' · Copy')
    if (session.reconnecting) $('#mode').textContent = t('Reconnecting to your village…')
    tip('', 0)
  }
}
function languageMenu(playing) {
  modal(
    'Language',
    `<div id="languages" translate="no">
    ${Object.entries(languages)
      .map(
        ([code, name]) =>
          `<button lang="${code === 'pig' ? 'en-x-piglatin' : code}" data-language="${code}" class="${code === language ? 'gold' : 'cream'}" aria-pressed="${code === language}">${name}${code === language ? icon('check') : ''}</button>`,
      )
      .join('')}
    </div>`,
  )
  for (const button of content.querySelectorAll('#languages button'))
    button.onclick = () => {
      setLanguage(button.dataset.language)
      applyLanguage()
      if (playing) menu()
      else close()
    }
}
$('#language').onclick = () => languageMenu(false)
for (let i = 0; i < 28; i++) {
  const size = 2 + Math.random() * 4
  const dot = document.createElement('i')
  dot.style.cssText =
    'left:' +
    Math.random() * 100 +
    '%;top:' +
    Math.random() * 100 +
    '%;width:' +
    size +
    'px;height:' +
    size +
    'px;animation-delay:-' +
    Math.random() * 10 +
    's;animation-duration:' +
    (5 + Math.random() * 5) +
    's'
  $('#pollen').append(dot)
}

function audioButton() {
  $('#sound').innerHTML = icon(muted ? 'mute' : 'sound')
  $('#sound').setAttribute('aria-label', t(muted ? 'Turn on sounds' : 'Mute sounds'))
}
applyLanguage()
$('#sound').onclick = () => {
  toggleMute()
  audioButton()
}
document.addEventListener(
  'click',
  (e) => {
    const button = e.target.closest('button')
    if (button && !button.dataset.action && button.id !== 'sound') play('tap')
  },
  true,
)

function clearInput() {
  keys.clear()
  if (session?.ready) {
    session.dx = session.dz = session.turn = 0
    send()
  }
  drag = null
  stickX = stickY = 0
  $('#stick div').style.transform = ''
}
window.addEventListener('blur', clearInput)

function closeWall() {
  if (!session?.wall) return
  delete session.wall
  send('artBoard', { kind: 'close' })
}
function modal(title, html) {
  closeWall()
  clearInput()
  $('#heading').textContent = t(title)
  content.innerHTML = html
  if (language !== 'en') labelsFor(content)()
  addIcons(content)
  dialog.scrollTop = 0
  if (!dialog.open) dialog.showModal()
  focusMenu()
}
function close() {
  closeWall()
  dialog.close()
  content.replaceChildren()
  if (session && !session.ready) leave()
  else focusMenu()
}
$('#close').onclick = close
dialog.oncancel = (e) => {
  e.preventDefault()
  close()
}

function help() {
  modal(
    'How to play',
    `
    <p>Press Stink to make nearby friends run away! Running and eating tacos won’t make you stinky.</p>
    <p>Fart to let off some stink. Pooping leaves the meter just where it was! Watch for hearts when friends come back.</p>
    <p>Follow a path between cottages or pick a Forest walk. Use the gold button to play with the things around you. Walk up to a tree or a trail sign to discover more.</p>
    <p>Monday to Friday is school time! Tap the day or press L to have breakfast with ${companion()}. Choose Skip school after breakfast and the slingshot sends you both to school for a six-second time out!</p>
    <p>Before sunset, try one question, make art, play music or run with the class. Remote learning in your playroom counts too. Miss the last bell and the slingshot comes for you. Weekends are free!</p>
    <p>Follow the yellow signs to Forest School. Earn any three A+ grades for your certificate! Try Maths, Reading, Nature, Art or Music. Choose Challenges for new puzzles, Ribbon race and Bubble pop. Open More activities for Mrs. Key’s club, Class post and the class list. You can also play Class tag, Star hunt and Freeze dance with the whole class. Your plush has a white ring.</p>
    <p>In multiplayer, open Friends &amp; trips and choose Invite a player. Pick Playdate or Sleepover. Tap the heart to answer an invitation.</p>
    <p>Mrs. Key needs helpers! Choose Help out at school, then share a snack, play and tuck in Butmin and Butsley. Find Family fun and Sleepover under Friends &amp; trips.</p>
    <p>Tap My door to find your cottage. Pick Rooms inside to visit the bedrooms, play piano, read a book or brush your teeth. Pick a snack at the table, or take a bath to freshen up.</p>
    <p>Use Friends &amp; trips (V) to find a friend’s house. Plan a playdate or sleepover on weekends and half-terms. On half-term days you can fly to Finland or Spain. Look for snow in Finland in winter!</p>
    <p>Each day has six hours of sunshine. Each hour takes one real minute. Night lasts 40 seconds.</p>
    <p>At night, go inside your cottage and choose Sleep until morning. Move or press Wake up to get up early. By day, take a short nap beside the bed.</p>
    <p>${companion()} follows you and copies you! Meet ${companion()} to think of a craft, pass a ball or sit quietly.</p>
    <p>In the playroom, walk to a toy or pick Toys &amp; crafts. Use the gold button to keep playing. Move to get up. You can also find the toys and Full screen in the game menu.</p>
    <p>Open Characters to change your name, hat and accessories.</p>
    <div id="guide">${
      controllerHelp() ||
      `
      <kbd>T</kbd><span>Forest walk or choose a room indoors</span>
      <kbd>R</kbd><span>Enter, use furniture or go out</span>
      <kbd>W A S D</kbd><span>Move or use the arrows</span>
      <kbd>Q / E</kbd><span>Turn in place or drag to look</span>
      <kbd>Space</kbd><span>Jump</span>
      <kbd>G</kbd><span>Get stinky</span>
      <kbd>C</kbd><span>Change character</span>
      <kbd>F / P</kbd><span>Fart or poop</span>
      <kbd>H</kbd><span>Toggle your hat</span>`
    }
    </div>
    <p>${usingController() ? 'Use the right stick to scroll. Press the right face button to go back.' : 'On touchscreens, use the stick and tap the action buttons. Press a button on a connected controller to switch.'}</p>
    <button class="gold">Got it!</button>`,
  )
  $('#content button').onclick = close
}
$('#help').onclick = help
const companion = () => twinName(outfit.character)
const hatIcon = (style) => (style === 'Crown' ? 'crown' : style === 'Party hat' ? 'party' : 'bat')
$('#closet').onclick = () => chooseCharacter()
async function chooseCharacter(wardrobe = false) {
  const button = (field, name, selected) =>
    `<button data-${field}="${name}" class="${selected ? 'gold' : 'cream'}" aria-pressed="${selected}">${name}</button>`
  const choices = wardrobe
    ? '<span>Hats</span><span>Accessories</span>' +
      ['None', ...hats]
        .map(
          (hat, i) =>
            button('hat', hat, hat === (outfit.hat ? outfit.hatStyle : 'None')) +
            button('accessory', accessories[i], accessories[i] === outfit.accessory),
        )
        .join('')
    : characters.map((name) => button('character', name, name === outfit.character)).join('')
  modal(
    wardrobe ? 'Wardrobe' : 'Characters',
    `
    <canvas id="outfit" aria-label="Drag to turn your character"></canvas>
    ${wardrobe ? '' : `<p id="pair" aria-live="polite">My twin · ${companion()}</p>`}
    <div id="characters" role="group" aria-label="${wardrobe ? 'Hats and accessories' : 'Choose a character'}">
      ${choices}
    </div>
    <div id="outfitActions">
      ${
        wardrobe
          ? '<button class="cream" id="back">Characters</button>'
          : `
      <button class="cream" id="wardrobe">Wardrobe</button>
      <button class="cream" id="rename">Name</button>
      <button class="pink" id="toggle" data-icon="${hatIcon(outfit.hatStyle)}" aria-pressed="${outfit.hat}">${outfit.hatStyle}</button>`
      }
      <button class="blue" id="done">Done</button>
    </div>`,
  )
  const canvas = $('#outfit')
  for (const choice of document.querySelectorAll('#characters button')) {
    choice.onclick = () => {
      const field = Object.keys(choice.dataset)[0]
      const value = choice.dataset[field]
      if (field === 'hat') {
        saveHat(value !== 'None')
        if (outfit.hat) outfit.hatStyle = value
        localStorage.setItem('buttie-hat-style', outfit.hatStyle)
      } else {
        outfit[field] = value
        localStorage.setItem('buttie-' + field, value)
      }
      for (const other of document.querySelectorAll('#characters [data-' + field + ']')) {
        other.className = other === choice ? 'gold' : 'cream'
        other.setAttribute('aria-pressed', String(other === choice))
      }
      if ($('#pair')) $('#pair').textContent = t('My twin') + ' · ' + companion()
      send(undefined, outfit)
    }
  }
  if (wardrobe) $('#back').onclick = () => chooseCharacter()
  else {
    $('#wardrobe').onclick = () => chooseCharacter(true)
    $('#rename').onclick = () => rename(true)
    $('#toggle').onclick = () => {
      saveHat(!outfit.hat)
      $('#toggle').setAttribute('aria-pressed', String(outfit.hat))
      send(undefined, outfit)
      play('hat')
    }
  }
  $('#done').onclick = close
  try {
    const { fittingRoom } = await import('./view.js')
    await fittingRoom(canvas, outfit, () => controls.lookX)
  } catch (error) {
    if (canvas.isConnected) showError('The 3D preview needs WebGL 2. Try enabling graphics acceleration.')
    console.error(error)
  }
}
function rename(back = false) {
  modal(
    'Your name',
    `
    <p>Pick a nickname for your plush. Other players can see it.</p>
    <form>
      <input id="nickname" aria-label="Nickname" autocomplete="off" maxlength="16" placeholder="${session ? defaultName(session.id) : 'Butty + your number'}">
      <button type="submit" class="gold">Save name</button>
      <button type="button" class="cream" id="defaultName">Use my Butty number</button>
    </form>`,
  )
  const input = $('#nickname')
  input.value = outfit.nickname
  if (!usingController()) input.focus()
  function apply(value) {
    outfit.nickname = nickname(value)
    localStorage.setItem('buttie-name', outfit.nickname)
    send(undefined, outfit)
    if (back) chooseCharacter()
    else close()
  }
  input.form.onsubmit = (e) => {
    e.preventDefault()
    apply(input.value)
  }
  $('#defaultName').onclick = () => apply('')
}
function trailMenu() {
  modal(
    'Forest walk',
    '<p>Pick a path, then walk straight ahead. Turn at the loop to visit another clearing!</p>' +
      trails
        .map(
          ({ name }, i) =>
            `<button class="${['blue', 'pink', 'gold', 'cream', 'green'][i]}" data-trail="${i}" data-icon="${['pond', 'berry', 'mushroom', 'blossom', 'school'][i]}">${name}</button>`,
        )
        .join(''),
  )
  for (const button of content.querySelectorAll('[data-trail]'))
    button.onclick = () => {
      close()
      send('trail', { trail: Number(button.dataset.trail) })
    }
}
function forestMenu(p, more = false) {
  const area = surroundings(p)
  if (!area) return
  const { here, nature, trail } = area
  const choices = more ? nature : trail >= 0 ? here : [...here, ...nature]
  const buttons = choices
    .map((kind, i) => {
      const { label, icon } = activity(kind)
      return `<button class="${['gold', 'blue', 'pink', 'green'][i % 4]}" data-forest="${kind}" data-icon="${icon}">${label}</button>`
    })
    .join('')
  modal(
    more ? 'Forest fun' : area.place,
    `
    <div id="explore">
      ${trail === 4 && !more ? '<button class="gold" id="goClass" data-icon="school">Go to class</button>' : ''}
      ${buttons}
      ${trail >= 0 ? `<button class="cream" id="more" data-icon="trees">${more ? 'Back to ' + area.place : 'More forest fun'}</button>` : ''}
      <button class="cream" id="outdoorTwin" data-icon="plush">Meet ${companion()}</button>
    </div>`,
  )
  for (const item of content.querySelectorAll('[data-forest]')) {
    item.onclick = () => {
      close()
      send('explore', { kind: item.dataset.forest })
    }
  }
  if ($('#goClass')) $('#goClass').onclick = () => travel('goSchool')
  if ($('#more')) $('#more').onclick = () => forestMenu(p, !more)
  $('#outdoorTwin').onclick = () => twinMenu(false)
}
function pupil() {
  return session?.frame?.players.find((p) => p.id === session.id)
}
function travel(action, kind, choice) {
  if (dialog.open) close()
  clearInput()
  send(action, { kind, choice })
}
function timetableLabel(p, day) {
  return t(
    day.name +
      ' · ' +
      (p.trip
        ? 'Back to village'
        : day.halfTerm
          ? 'Half-term · Home'
          : day.weekend
            ? 'Home'
            : day.done
              ? 'Present ✓'
              : day.late
                ? 'Late'
                : day.due
                  ? 'School time'
                  : 'After school'),
  )
}
function timetable() {
  const p = pupil()
  if (!p || p.sling || p.classroom || session.reconnecting) return
  if (p.trip) return travel('village')
  const { name, day, free, done, late, due, canSkip } = schoolStatus(p, session.frame.time)
  if (free) return travel('homeDay')
  if (canSkip) session.breakfastPrompt = day
  let note = 'The bell has rung. You can still practise with ' + companion() + '.'
  if (done) note = 'You’re marked present! You can keep playing or learn something else.'
  else if (late)
    note = 'You arrived late. Try one activity with ' + companion() + ' to get your Present stamp!'
  else if (canSkip) note = 'Breakfast finished! Are we going to school?'
  else if (due)
    note = 'Try one activity before sunset. You can have breakfast with ' + companion() + ' first!'
  if (isFriday(session.frame.time)) note += ' <span>Look for Friday fun!</span>'
  modal(
    name + (due ? ' · School time' : ''),
    `
    <p>${note}</p>
    ${due && !canSkip ? '<button class="green" id="breakfast" data-icon="pancakes">Have breakfast</button>' : ''}
    <button class="gold" id="attend" data-icon="school">Go to school</button>
    <button class="blue" id="learn" data-icon="book">Remote learning</button>
    <p>Learn with ${companion()} in your playroom. Even one try at a question counts for attendance!</p>
    ${
      canSkip
        ? '<button class="pink" id="skipSchool" data-icon="slingshot">Skip school</button><p>Skip school and the slingshot will send you both straight to time out!</p>'
        : '<button class="cream" id="later">Keep playing</button>'
    }`,
  )
  if ($('#breakfast')) $('#breakfast').onclick = () => foodMenu(true)
  $('#attend').onclick = () => travel('goSchool')
  $('#learn').onclick = () => travel('remote')
  if (canSkip) $('#skipSchool').onclick = () => travel('skipSchool')
  else $('#later').onclick = close
}
$('#schoolDay').onclick = timetable
function register() {
  const el = $('#register')
  if (!el) return
  const { name, weekend, halfTerm, done, late, due, seconds } = schoolStatus(pupil(), session.frame.time)
  const text =
    name +
    ' · ' +
    (halfTerm
      ? 'Half-term'
      : weekend
        ? 'Weekend'
        : done
          ? 'Present ✓'
          : late
            ? 'Late · Try one activity'
            : due
              ? 'Try one activity · ' + countdown(seconds) + ' left'
              : 'After school')
  if (el.textContent !== t(text)) el.textContent = t(text)
  el.classList.toggle('present', done)
}
function study(p, remote = false) {
  session.cheer = undefined
  if (session.frame.social?.invite?.from === p.id)
    send('cancelInvite', { choice: session.frame.social.invite.token })
  play('bell')
  session.refreshLessons = startLessons({
    time: () => session.frame.time,
    friday: () => isFriday(session.frame.time),
    twin: companion(),
    roster: characters.join('|'),
    progress: p.care,
    care: travel,
    day: () => schoolStatus(pupil(), session.frame.time).day,
    artClass: {
      character: p.character,
      day: schoolStatus(p, session.frame.time).day,
      privateRoom: !!session.code,
      local: session.local,
      send,
      watch(callback) {
        session.wall = callback
        send('artBoard', { kind: 'open' })
      },
    },
    show: modal,
    close,
    remote,
    status: register,
    work(kind) {
      send('work', { kind })
      register()
    },
    run: (mode) => travel('classRun', mode),
    name: p.displayName,
    cheer: () => {
      session.cheer = performance.now()
    },
    story: () => {
      close()
      startTitles('school')
    },
    yard: () => forestMenu(p),
  })
}
function floorPlan() {
  modal(
    'Where shall we go?',
    `<div id="floorPlan">${rooms.map(([name, icon], i) => `<button data-room="${i}" class="${['pink', 'blue', 'green', 'gold'][i % 4]}" data-icon="${icon}">${name}</button>`).join('')}</div><button id="roomCamp" class="blue" data-icon="moon">Sleepover</button>`,
  )
  $('#roomCamp').onclick = () => familyMenu(session, pupil(), modal, travel, true)
  for (const b of content.querySelectorAll('[data-room]'))
    b.onclick = () => travel('room', undefined, Number(b.dataset.room))
}
function foodMenu(shortcut = false) {
  const { due, canSkip } = schoolStatus(pupil(), session.frame.time)
  modal(
    due && !canSkip ? 'Breakfast' : 'Snack time',
    Object.entries(foods)
      .map(
        ([id, name], i) =>
          `<button class="${['gold', 'cream', 'pink', 'blue'][i]}" data-food="${id}" data-icon="${id}">${name}</button>`,
      )
      .join(''),
  )
  for (const button of content.querySelectorAll('[data-food]'))
    button.onclick = () => {
      close()
      send(shortcut ? 'breakfast' : 'use', { food: button.dataset.food })
    }
}
function twinMenu(inRoom) {
  modal(
    'Your twin, ' + companion(),
    `
    <p>${inRoom ? 'What shall we do together?' : 'Say hello here or head home together to the playroom.'}</p>
    <button class="gold" data-twin="hello" data-icon="plush">Say hello</button>
    <button class="cream" data-twin="think" data-icon="star">Think together</button>
    <button class="green" id="projects" data-icon="butterfly">Arts &amp; crafts</button>
    ${inRoom ? '<button class="cream" id="pickToy" data-icon="blocks">Toys &amp; books</button>' : ''}
    <button class="blue" data-twin="catch" data-icon="ball">Play catch</button>
    <button class="pink" data-twin="quiet" data-icon="heart">Quiet moment</button>`,
  )
  $('#projects').onclick = craftMenu
  if (inRoom) $('#pickToy').onclick = toyMenu
  for (const button of content.querySelectorAll('[data-twin]'))
    button.onclick = () => {
      close()
      send(button.dataset.twin)
    }
}
function choices(title, entries) {
  modal(
    title,
    entries
      .map(
        ([label, image, action, choice], i) =>
          `<button class="${['gold', 'pink', 'blue', 'green', 'cream'][i % 5]}" data-icon="${image}" data-play="${action}" data-choice="${choice ?? ''}">${label}</button>`,
      )
      .join(''),
  )
  for (const button of content.querySelectorAll('[data-play]'))
    button.onclick = () => {
      const { play, choice } = button.dataset
      if (play === 'remote') return session.frame.social?.party ? travel('remote') : study(pupil(), true)
      if (play === 'craftMenu') return craftMenu()
      if (play === 'cupboard') return cupboard()
      close()
      send(play, choice === '' ? {} : { choice: Number(choice) })
    }
}
function craftMenu() {
  choices(
    'Arts & crafts',
    projects.map(({ title, icon }, i) => [title, icon, 'craft', i]),
  )
}
function cupboard() {
  choices('The cupboard', [
    ...boxes.map((name, i) => [name, 'box', 'box', i]),
    ...stories.map(([title, image], i) => [title, image, 'book', i]),
    ['Put everything back', 'house', 'tidy'],
  ])
}
function toyMenu() {
  choices('Toys & crafts', [
    ['Open cupboard', 'book', 'cupboard'],
    ['Arts & crafts', 'butterfly', 'craftMenu'],
    ['Ride the train', 'train', 'train'],
    ['Play with blocks', 'blocks', 'blocks'],
    ['Go in the tent', 'tent', 'tent'],
    ['Remote learning', 'school', 'remote'],
    ['Put everything back', 'box', 'tidy'],
  ])
}
function fullScreen() {
  return document.fullscreenElement || document.webkitFullscreenElement
}
function syncScreen() {
  const b = $('#fullscreen')
  b.innerHTML = icon(fullScreen() ? 'shrink' : 'expand')
  b.setAttribute('aria-label', t(fullScreen() ? 'Exit full screen' : 'Full screen'))
}
async function toggleScreen() {
  if (dialog.open) close()
  const root = document.documentElement
  try {
    if (fullScreen()) await (document.exitFullscreen || document.webkitExitFullscreen).call(document)
    else await (root.requestFullscreen || root.webkitRequestFullscreen).call(root)
  } catch {
    tip('Full screen isn’t available in this browser.')
  }
}
document.addEventListener('fullscreenchange', syncScreen)
document.addEventListener('webkitfullscreenchange', syncScreen)
$('#fullscreen').onclick = toggleScreen
$('#toys').onclick = toyMenu
function saveHat(on) {
  outfit.hat = on
  localStorage.setItem('buttie-hat', on ? 'yes' : 'no')
}
function privateMatch() {
  modal(
    'Private Server',
    `
    <button id="create" class="gold" data-icon="lock">Create room</button>
    <div class="divider">or join a friend</div>
    <form>
      <input placeholder="Room code" maxlength="6" autocomplete="off" minlength="6" required
        pattern="[A-HJ-NP-Za-hj-np-z2-9]{6}" title="Enter the six characters from your friend’s room" aria-label="Room code">
      <button type="submit" class="blue" data-icon="play">Join room</button>
    </form>`,
  )
  $('#create').onclick = () => start('create')
  $('form').onsubmit = (e) => {
    e.preventDefault()
    start('join/' + $('input').value.toUpperCase())
  }
}
$('#private').onclick = privateMatch
$('#quick').onclick = () => start('quick')
$('#local').onclick = () => start('local')
function refreshContinue() {
  const saved = lastGame()
  const button = $('#continueGame')
  button.disabled = !saved
  button.title = t(saved ? 'Continue your last game' : 'Play a game first to unlock Continue')
}
function checkpoint() {
  if (!session?.ready) return
  saveGame(session, yaw, pitch)
  session.nextSave = performance.now() + 2000
}
window.addEventListener('pagehide', checkpoint)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) checkpoint()
})
window.addEventListener('storage', (event) => {
  if (!event.key || event.key === saveKey) refreshContinue()
})
$('#continueGame').onclick = () => {
  const save = lastGame()
  if (!save) return refreshContinue()
  if (!save.online) return start('local', { save })
  if (save.bookmark) return start('continue', { save })
  offerSolo(save)
}
function offerSolo(save) {
  modal(
    'Continue solo?',
    `<p>We couldn’t get back into your village. You can pick up where you left off with ${twinName(save.player.character)} in Local Practise.</p>
    <button id="solo" class="green" data-icon="continue">Continue solo</button>
    ${save.bookmark ? '<button id="retryVillage" class="blue">Try again online</button>' : ''}
    <button id="toMenu" class="cream">Back to menu</button>`,
  )
  $('#solo').onclick = () => start('local', { save })
  if ($('#retryVillage')) $('#retryVillage').onclick = () => start('continue', { save })
  $('#toMenu').onclick = close
}

function showError(message) {
  leave()
  modal('Oops!', '<p></p><button class="blue">Back to menu</button>')
  $('#content p').textContent = t(message)
  $('#content button').onclick = close
}
function tip(text, ms = 2800, translated = false) {
  clearTimeout(tipTimer)
  $('#tip').textContent = translated ? text : t(text)
  $('#tip').style.opacity = 1
  tipTimer = setTimeout(() => ($('#tip').style.opacity = 0), ms)
}
function menu() {
  modal(
    'Game menu',
    `
    <p>${session.local ? 'Local Practise' : session.code ? 'Room ' + session.code : 'Quick Play'}</p>
    <button class="gold" id="resume" data-icon="play">Resume</button>
    <button class="cream" id="changeCharacter" data-icon="plush">Change character</button>
    <button class="blue" id="guideBtn">How to play</button>
    <button class="cream" id="menuLanguage" data-icon="globe">Language<span translate="no">${languages[language]}</span></button>
    <button class="cream" id="changeName">Change name</button>
    ${session.playroom ? '<button class="blue" id="menuToys" data-icon="blocks">Toys &amp; crafts</button>' : ''}
    ${!pupil().sling && !pupil().classroom ? '<button class="gold" id="menuDay" data-icon="school"></button><button class="pink" id="menuFriends" data-icon="heart">Friends &amp; trips</button>' : ''}
    <button class="green" id="menuScreen" data-icon="${fullScreen() ? 'shrink' : 'expand'}">${fullScreen() ? 'Exit full screen' : 'Full screen'}</button>
    <button class="pink" id="exit">Leave village</button>`,
  )
  $('#resume').onclick = close
  $('#changeCharacter').onclick = () => chooseCharacter()
  $('#changeName').onclick = () => rename()
  $('#guideBtn').onclick = help
  $('#menuLanguage').onclick = () => languageMenu(true)
  if ($('#menuDay')) {
    $('#menuDay').append(timetableLabel(pupil(), schoolStatus(pupil(), session.frame.time)))
    $('#menuDay').onclick = timetable
    $('#menuFriends').onclick = () => plans(session, pupil(), modal, travel, pupil().visit)
  }
  $('#menuScreen').onclick = toggleScreen
  if ($('#menuToys')) $('#menuToys').onclick = toyMenu
  $('#exit').onclick = () => leave(true)
}
$('#menu').onclick = menu
$('#code').onclick = async () => {
  try {
    await navigator.clipboard.writeText(session.code)
    tip('Room code copied!')
  } catch {
    tip('Room code ' + session.code)
  }
}
function leave(showCredit = false) {
  analytics.stop(performance.now(), true)
  const current = session
  checkpoint()
  refreshContinue()
  $('#fullscreen').hidden = true
  $('#mode').classList.remove('reconnecting')
  delete hud.dataset.school
  $('#classStatus').hidden = true
  session = null
  current?.connection?.leave()
  clearInput()
  view?.reset()
  dialog.close()
  content.replaceChildren()
  if (showCredit && current?.ready) startTitles('ending')
  else finishTitles()
}
function online(s, mode, visit, save) {
  s.connection = connectVillage(mode, {
    welcome: visit,
    onWall(cards) {
      s.wall?.(cards.filter((c) => c.id !== s.id))
    },
    bookmark: save?.bookmark,
    clearInput,
    sendInput: (fresh) => send(undefined, fresh ? outfit : undefined),
    offline() {
      if (s.reconnecting) return
      pauseAnalytics()
      s.reconnecting = true
      $('#mode').classList.add('reconnecting')
      $('#mode').textContent = t('Reconnecting to your village…')
      clearInput()
    },
    refused(path) {
      if (save && !s.ready) {
        leave()
        return offerSolo(save)
      }
      showError(
        path.startsWith('join/')
          ? 'That room is closed or full. Check your code and try again.'
          : 'Couldn’t reach the multiplayer village. Try again or choose Local Practise.',
      )
    },
    onFrame(data, welcome, fresh) {
      s.id = welcome.id
      s.code = welcome.code
      if (welcome.bookmark) s.bookmark = { room: welcome.room, key: welcome.bookmark }
      if (s.reconnecting) {
        s.reconnecting = false
        if (s.wall) send('artBoard', { kind: 'open' })
        $('#mode').classList.remove('reconnecting')
        clearInput()
        if (fresh && s.ready) {
          view.reset()
          yaw = pitch = 0
          close()
          tip('Welcome back! Your old spot expired, so you have a new one.')
        }
      }
      // Never replay effects from a movie, schoolwork or a lost connection.
      if (sequence || $('#lessons')) data.events = []
      else if (!fresh) data.events.unshift(...(s.frame?.events.slice(-24) || []))
      const before = pupil()
      const previousFrame = s.frame
      s.frame = data
      const me = pupil()
      if (s.ready && !sequence && previousFrame) updateVisits(s, previousFrame, modal, travel, close, tip)
      // Announce a new pupil once when their character arrives at the desk or in this game.
      if (
        me &&
        !sequence &&
        !me.sling &&
        !me.classroom?.until &&
        atSchool(me) &&
        ($('#lessons') || me.classroom)
      ) {
        s.roll ??= new Set()
        let arrived = false
        for (const child of data.pupils || []) {
          const key = child.id + '-' + child.character
          if (!s.roll.has(key)) {
            s.roll.add(key)
            if (before && before.classroom?.mode === me.classroom?.mode) arrived = true
          }
        }
        if (arrived) {
          const caption = $('#teacher span')
          if (caption) {
            const prompt = caption.querySelector('small')
            caption.textContent = t('Mrs. Key · ' + welcomeClass())
            if (prompt) caption.append(prompt)
          } else if (me.classroom) tip('Mrs. Key · ' + welcomeClass(), 3600)
        }
      }
      if (me?.visit === undefined && me?.toys?.gallery) s.gallery = me.toys.gallery
      if (!s.ready) enter(s, !fresh, save)
    },
  })
}

let loading
async function start(mode, { visit, save } = {}) {
  const s = (session = { local: mode === 'local', ready: false, dx: 0, dz: 0, accumulator: 0 })
  if (visit || save) modal('Welcome back!', '<p>Returning to your village…</p>')
  else modal('Off we go!', '<p>Finding the forest clearing…</p>')
  try {
    loading ??= import('./view.js').then((module) => module.buildView(world))
    view = await loading
    if (s !== session) return
    if (s.local) {
      s.game = save ? restoreLocal(save) : new Game()
      s.id = save ? save.player.id : s.game.addPlayer().id
      if (!save) send(undefined, outfit)
      s.frame = s.game.frame()
      enter(s, !!save, save)
    } else online(s, mode, visit, save)
  } catch (error) {
    loading = null
    if (s === session)
      showError('Couldn’t load the village. Please check that WebGL 2 is enabled and reload.')
    console.error(error)
  }
}
function enter(s, restored = false, save) {
  s.ready = true
  close()
  yaw = save?.yaw ?? (restored ? pupil()?.yaw : 0) ?? 0
  pitch = save?.pitch ?? 0
  if (save) send(undefined, outfit)
  checkpoint()
  $('#code').hidden = !s.code
  $('#code').textContent = t('Room ' + s.code + ' · Copy')
  window.speechSynthesis?.getVoices()
  if (restored) {
    finishTitles()
    if (save && s.id !== save.player.id) tip('Welcome back! Your new house is Butty ' + s.id + '.')
    return
  }
  startTitles('opening')
}

function startTitles(scene) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  clearInput()
  sequence = { scene, still, start: null, replay: scene === 'school' }
  $('#fullscreen').hidden = true
  $('#home').hidden = hud.hidden = $('#menu').hidden = $('#help').hidden = true
  world.hidden = titles.hidden = false
  titles.dataset.scene = scene
  titles.classList.toggle('signed', scene === 'ending')
  $('#speech').hidden = true
  $('#skip span').textContent = t(scene === 'ending' ? 'Main menu' : 'Skip')
  $('#skip').focus({ preventScroll: true })
  play(scene === 'school' ? 'bell' : scene)
}

function runTitles(now) {
  const { start, still } = sequence
  let elapsedScene = start === null ? 0 : Math.max(0, (now - start) / 1000)
  const { jump, use, menu } = controls.pressed
  if (jump || use || menu) return finishTitles()
  if (sequence.scene === 'opening' && elapsedScene >= (still ? 1.55 : 3.34)) {
    sequence.scene = titles.dataset.scene = 'school'
    sequence.start = null
    elapsedScene = 0
    play('bell')
  }
  if (sequence.scene === 'school') {
    const elapsed = elapsedScene
    elapsedScene = advanceSchool(sequence.time ?? 0, elapsed - (sequence.elapsed ?? 0), linePlaying())
    sequence.time = elapsedScene
    sequence.elapsed = elapsed
    if (elapsedScene >= schoolDuration) return finishTitles()
    const line = schoolLine(elapsedScene)
    if (elapsedScene >= wakeAt && !sequence.awake) {
      sequence.awake = true
      play('awaken')
    }
    if (line !== sequence.line) {
      sequence.line = line
      $('#speech').hidden = !line
      if (line) {
        $('#speaker').textContent = line.speaker
        $('#words').textContent = t(line.text)
        $('#speech').dataset.speaker = line.speaker
        speakLine(line)
      }
    }
    titles.classList.toggle('signed', elapsedScene >= creditAt)
    view.showSchool(elapsedScene, still, elapsed)
  } else {
    const ending = sequence.scene === 'ending'
    if (ending && elapsedScene >= (still ? 2.8 : 4.6)) return finishTitles()
    view.showTitles(elapsedScene, ending, still)
  }
  // Exclude the first WebGL shader compilation of each set from the animation clock.
  if (sequence.start === null) sequence.start = performance.now()
}

function finishTitles() {
  const replay = sequence?.replay
  stopLine()
  $('#speech').hidden = true
  sequence = null
  titles.hidden = true
  $('#help').hidden = false
  const playing = !!session?.ready
  $('#home').hidden = playing
  hud.hidden = world.hidden = $('#menu').hidden = !playing
  if (!playing) return focusMenu()
  session.last = performance.now()
  if (replay) return tip(pupil()?.playroom ? 'Back in the playroom!' : 'Back in the schoolyard!', 1600)
  tip(
    usingController()
      ? 'Left stick to run · Right stick to look'
      : matchMedia('(pointer:coarse)').matches
        ? 'Drag to turn · Use the stick to run'
        : 'WASD to run · Drag or Q/E to turn',
    4200,
  )
}
titles.onclick = finishTitles

function send(action, appearance) {
  const s = session
  if (!s) return
  const input = { dx: s.dx, dz: s.dz, turn: s.turn, yaw, action, ...appearance }
  if (s.local) s.game.input(s.id, input)
  else s.connection?.send(input)
}
function act(action) {
  if (!session?.ready || session.reconnecting || dialog.open || sequence) return
  const p = pupil()
  if (p.sling || p.classroom?.until) return
  if (p.classroom) {
    if (action === 'use') travel('goSchool')
    else if (action === 'home' || action === 'trail') travel('yard')
    return
  }
  if (action === 'timetable') return timetable()
  if (action === 'friends' && p.camp) return familyMenu(session, p, modal, travel)
  if (action === 'friends') return plans(session, p, modal, travel, p.visit)
  if (p.trip) {
    if (action === 'home' || action === 'trail') return travel('village')
    if (action === 'jump' || action === 'hat') send(action)
    return
  }
  if (action === 'trail') {
    if (p.inside) return floorPlan()
    if (!outside(p)) return trailMenu()
    return send('village')
  }
  if (action === 'use') {
    const target = interaction(p, p.twin, session.frame.time)
    if (!target) return
    if (target.action === 'family') return familyMenu(session, p, modal, travel)
    if (target.action === 'knock') return plans(session, p, modal, travel, target.choice)
    if (target.action === 'school') return study(p)
    if (target.action === 'explore') return forestMenu(p)
    if (target.action === 'cupboard') return cupboard()
    if (target.action === 'twin' && p.thinking > session.frame.time) return send('craft', { choice: p.idea })
    if (target.action === 'food') return foodMenu()
    if (target.action === 'twin') return twinMenu(p.playroom)
    if (['pass', 'finish'].includes(target.action)) action = target.action
  }
  send(action)
}
for (const button of actions) {
  button.onclick = () => {
    act(button.dataset.action)
    button.blur()
  }
}
$('#trail').onclick = () => act('trail')
$('#friends').onclick = () => act('friends')
$('#playroom').onclick = () => act('playroom')
$('#doorway').onclick = () => act(session?.atDoor ? 'use' : 'home')
$('#use').onclick = () => act('use')
const bindings = {
  KeyV: 'friends',
  KeyT: 'trail',
  KeyL: 'timetable',
  KeyG: 'stink',
  KeyR: 'use',
  KeyF: 'fart',
  KeyP: 'poop',
  KeyH: 'hat',
  Space: 'jump',
}
window.addEventListener('keydown', (e) => {
  if (sequence) {
    if (['Escape', 'Enter', 'Space'].includes(e.code) && e.target !== $('#sound')) {
      e.preventDefault()
      if (!e.repeat) finishTitles()
    }
    return
  }
  if (!session?.ready || e.metaKey || e.ctrlKey || e.altKey) return
  if (dialog.open) {
    if (e.code.startsWith('Arrow') && $('.forestMaze')) {
      e.preventDefault()
      if (!e.repeat) document.querySelector(`[data-move="${e.code.slice(5)}"]`)?.click()
    }
    return
  }
  if (e.code === 'Escape' || e.code === 'KeyC') {
    e.preventDefault()
    if (e.code === 'KeyC') chooseCharacter()
    else menu()
    return
  }
  keys.add(e.code)
  if (bindings[e.code]) {
    e.preventDefault()
    if (!e.repeat) act(bindings[e.code])
  }
})
window.addEventListener('keyup', (e) => keys.delete(e.code))

const stick = $('#stick')
stick.onpointerdown = (e) => {
  stick.setPointerCapture(e.pointerId)
  stick.onpointermove(e)
}
stick.onpointermove = (e) => {
  if (!stick.hasPointerCapture(e.pointerId)) return
  const r = stick.getBoundingClientRect()
  const x = e.clientX - r.left - r.width / 2,
    z = e.clientY - r.top - r.height / 2
  const len = Math.max(32, Math.hypot(x, z))
  stickX = x / len
  stickY = z / len
  $('#stick div').style.transform = 'translate(' + stickX * 32 + 'px,' + stickY * 32 + 'px)'
}
stick.onlostpointercapture = () => {
  stickX = stickY = 0
  $('#stick div').style.transform = ''
}
world.onpointerdown = (e) => {
  drag = e
  world.setPointerCapture(e.pointerId)
}
world.onpointermove = (e) => {
  if (drag?.pointerId !== e.pointerId || session?.inside) return
  yaw -= (e.clientX - drag.clientX) * 0.008
  pitch = Math.max(-0.91, Math.min(3.2, pitch + (e.clientY - drag.clientY) * 0.012))
  drag = e
}
world.onlostpointercapture = () => {
  drag = null
}
const key = (...codes) => Number(codes.some((code) => keys.has(code)))

function update(now) {
  requestAnimationFrame(update)
  if (session?.ready && now >= session.nextSave) checkpoint()
  readController(now, !!sequence || session?.ready)
  const current = pupil()
  // Lessons are played inside a dialog. Other dialogs, stories and
  // background tabs are outside active play, even in a live village.
  const lesson = dialog.open && $('#lessons')?.dataset.lesson
  const playing = !sequence && !document.hidden && document.hasFocus() && (!dialog.open || lesson)
  analytics.tick(now, playing ? playContext(session, current, lesson) : null)
  const late = current?.sling || current?.classroom?.until
  if (late && !session.late) {
    if (sequence) finishTitles()
    if (dialog.open) close()
    clearInput()
    play(current.sling ? 'sling' : 'bell')
  }
  if (session) session.late = !!late
  if (sequence) runTitles(now)
  else if (session?.ready && $('#lessons')) {
    session.last = now
    session.refreshLessons?.()
    register()
    const pupils = session.frame.pupils || []
    schoolRoll(pupils, (mode) => travel('classRun', mode))
    view.showLesson(now, session.cheer, $('dialog').offsetHeight, current, pupils)
  } else if (session?.ready) loop(session, now)
}
requestAnimationFrame(update)

function loop(s, now) {
  const dt = Math.max(0, Math.min(0.1, (now - s.last) / 1000))
  s.last = now
  const { pressed, lookX, lookY } = controls
  if (pressed.menu || pressed.characters) {
    if (pressed.characters) chooseCharacter()
    else menu()
    return
  }
  if (s.reconnecting) return
  s.turn = dialog.open ? 0 : Math.min(1, Math.max(-1, key('KeyQ') - key('KeyE') - lookX))
  if (pupil()?.classroom || pupil()?.trip) yaw = pitch = 0
  else if (!s.inside) {
    yaw += s.turn * dt * 2.35
    pitch = Math.max(-0.91, Math.min(3.2, pitch + lookY * dt * 3.1))
    if (pressed.center) {
      const player = s.frame.players.find((p) => p.id === s.id)
      if (player) yaw = player.angle + Math.PI
      pitch = 0
    }
  }
  const x = key('KeyD', 'ArrowRight') - key('KeyA', 'ArrowLeft') + stickX + controls.x
  const z = key('KeyS', 'ArrowDown') - key('KeyW', 'ArrowUp') + stickY + controls.z
  s.dx = x * Math.cos(yaw) + z * Math.sin(yaw)
  s.dz = -x * Math.sin(yaw) + z * Math.cos(yaw)
  if (pressed.trail) act('trail')
  else if (pressed.home) $('#doorway').click()
  else if (pressed.use && !$('#use').hidden) act('use')
  else {
    for (const button of actions) {
      if (pressed[button.dataset.action]) act(button.dataset.action)
    }
  }
  if (sequence) return
  if (s.local && !dialog.open) {
    send()
    s.accumulator += dt
    while (s.accumulator >= step) {
      s.game.tick()
      s.accumulator -= step
    }
    s.frame = s.game.frame()
  }
  const frame = s.frame,
    p = frame.players.find((v) => v.id === s.id)
  if (!p) {
    leave()
    return
  }
  if (p.inside !== s.inside || p.playroom !== s.playroom || p.trip !== s.trip) {
    $('#fullscreen').hidden = $('#toys').hidden = !p.playroom
    hud.classList.toggle('playing', p.playroom)
    hud.classList.toggle('inside', p.inside)
    s.playroom = p.playroom
    s.inside = p.inside
    s.trip = p.trip
    hud.classList.toggle('away', !!p.trip)
    $('#tripInfo').hidden = !p.trip
    s.stars = 0
    if (p.inside) yaw = pitch = 0
    clearInput()
  }
  const clock = daylight(frame.time)
  if (s.night !== clock.night || s.seconds !== clock.seconds) {
    const timer = $('#clock')
    timer.classList.toggle('night', clock.night)
    timer.innerHTML = clock.night
      ? icon('moon') + t('Night · Dawn in ' + clock.seconds + 's')
      : icon('sun') + t('Day · Night in ' + countdown(clock.seconds))
    if (s.night !== undefined && s.night !== clock.night)
      tip(
        clock.night ? 'Bedtime! You can sleep in your cottage.' : 'Good morning, ' + p.displayName + '!',
        3500,
      )
    s.night = clock.night
    s.seconds = clock.seconds
  }
  const day = schoolStatus(p, frame.time)
  const label = timetableLabel(p, day)
  if ($('#schoolDay span').textContent !== label) {
    $('#schoolDay span').textContent = label
    $('#schoolDay').className = day.due ? 'gold' : day.free ? 'green' : 'cream'
    if (day.due && s.day !== undefined) play('bell')
    s.day = day.day
  }
  if (day.due && day.seconds <= 12 && s.reminder !== day.day) {
    s.reminder = day.day
    tip('Last bell soon! Try one school activity.', 3200)
    play('bell')
  }
  const state = p.sling ? 'sling' : p.classroom?.until ? 'timeout' : p.classroom ? 'running' : ''
  if (state !== s.school) {
    if (s.school || state) {
      clearInput()
      yaw = state === 'running' ? 0 : schoolYaw
      pitch = 0
      if (state === 'timeout') play('bell')
      delete $('#classStatus').dataset.cue
      s.cues = {}
      if (s.school === 'running') tip('', 0)
      if (state === 'sling') tip('', 0)
    }
    s.school = state
    hud.dataset.school = state
    $('#classStatus').hidden = !state
  }
  if (state) {
    const c = p.classroom
    const panel = $('#classStatus')
    const message =
      state === 'sling'
        ? 'You’re late! School slingshot!'
        : state === 'timeout'
          ? 'Time out · ' + Math.ceil(c.until - frame.time) + 's · Breathe with ' + companion()
          : classMessage(frame, p, s.cues, tip, panel)
    if (panel.textContent !== t(message)) panel.textContent = t(message)
  }
  const action = p.trip
    ? null
    : p.classroom
      ? { action: 'lessons', label: 'Lessons' }
      : interaction(p, p.twin, frame.time)
  const { party, invite } = frame.social || {}
  const host = neighbours[p.visit]?.name
  const owner = party && frame.players.find((other) => other.id === party.host)
  hud.classList.toggle('visiting', !!host || !!party)
  $('#friends').classList.toggle('gold', !!invite)
  $('#friends').classList.toggle('pink', !invite)
  $('#friends').hidden = !!state
  const plansLabel =
    (invite && (invite.to === p.id ? 'Invitation!' : 'Invitation sent!')) ||
    (party && partyName(party.kind) + ' · ' + party.ids.length + '/' + partyLimit) ||
    p.trip ||
    (p.camp && 'Sleepover') ||
    (host
      ? (p.visitKind === 'sleepover' ? 'Sleepover' : p.visitKind === 'playdate' ? 'Playdate' : 'Visit') +
        ' · ' +
        host
      : 'Friends & trips')
  if ($('#friends span').textContent !== t(plansLabel)) $('#friends span').textContent = t(plansLabel)
  if (p.trip) {
    const { weather, prize } = forecast(p.trip, frame.time)
    const n = starCount(p)
    if (s.stars < n) {
      play(n === stars.length ? 'bell' : 'note' + (n - 1))
      if (n === stars.length) tip('You made a ' + prize + ' by the water!', 4000)
    }
    s.stars = n
    const info = day.season + ' · ' + weather + '\n★ ' + n + ' / ' + stars.length
    if ($('#tripInfo').textContent !== t(info)) $('#tripInfo').textContent = t(info)
  }
  $('#trail').hidden = p.playroom || !!state || !!p.trip
  $('#trail span').textContent = t(p.inside ? 'Rooms' : outside(p) ? 'Back to village' : 'Forest walk')
  $('#playroom').hidden = !p.inside
  $('#playroom span').textContent = t(p.playroom ? 'Back to house' : 'Playroom')
  s.atDoor = action?.action === 'enter'
  $('#doorway span').textContent = p.classroom
    ? t('Schoolyard')
    : p.trip
      ? t('Back to village')
      : (host ?? homeLabel(owner || p)) +
        ' · ' +
        t(p.inside ? 'Go outside' : s.atDoor ? 'Enter home' : 'My door')
  $('#use').hidden = !action
  $('#use span').textContent = t(
    party && action?.action === 'family'
      ? partyName(party.kind)
      : action?.action === 'twin' && p.thinking > frame.time
        ? 'Make a ' + projects[p.idea].title.toLowerCase()
        : action?.label || '',
  )
  const stinky = p.stink >= smelly
  if (stinky && !s.stinky) tip('Phew! Try a fart or a bubble bath!')
  s.stinky = stinky
  frame.events = frame.events.filter(
    (event) => event.id === s.id || (!p.inside && !event.inside) || party?.ids.includes(event.id),
  )
  for (const event of frame.events) {
    if (event.action !== 'explore' || Math.hypot(event.x - p.x, event.z - p.z) < 15)
      play(event.action === 'explore' ? event.kind : event.action)
    if (event.id !== s.id) continue
    analytics.action(event.action)
    if (event.action === 'goSchool' || event.action === 'remote') {
      yaw = event.action === 'remote' ? 0 : schoolYaw
      pitch = 0
      if (!p.sling && !p.classroom) study(p, event.action === 'remote')
    }
    if (event.action === 'explore') {
      yaw = event.angle
      pitch = 0
      const { kind } = event
      const sign = kind === 'sign' && trails[p.outing?.trail]
      tip(
        sign ? 'This way to ' + sign.name + '!' : activity(kind).message.replace('Butko', companion()),
        2800,
      )
    }
    if (event.action === 'trail' || event.action === 'village') {
      const walk = event.action === 'trail'
      yaw = walk ? event.angle + Math.PI : 0
      pitch = 0
      clearInput()
      tip(walk ? 'Follow the path ahead!' : 'Back in the village!', 1600)
    }
    if (['door', 'exit', 'porch', 'calendar', 'return'].includes(event.action)) {
      yaw = event.angle
      pitch = 0
      clearInput()
      if (event.action === 'return' && dialog.open) close()
      if (event.action === 'porch') tip('', 0)
      else
        tip(
          event.action === 'door'
            ? 'Your front door'
            : event.action === 'calendar'
              ? day.season + ' · ' + day.name + (day.halfTerm ? ' · Half-term!' : '')
              : 'Back in the village!',
          1600,
        )
    }
    const toys = p.toys
    const message = {
      volunteer: 'Butty & Butko · We do! Let’s share a snack.',
      den: 'Everyone’s here! Choose Family fun.',
      endCamp: 'Thanks for coming! ♥',
      camp: 'Pyjama party! Tap Sleepover for snacks, music and lights out.',
      picnic: 'Strawberries for everyone!',
      disco: 'Everybody dance!',
      lightsOut: 'Sweet dreams, everyone!',
      visit: 'Welcome to ' + host + '’s house!',
      playdate: 'Playdate with ' + host + '! Pick a toy together.',
      sleepover: 'Tap Sleepover for a dance or lights out!',
      bedtime: 'Sweet dreams! ♥',
      party: party ? 'Everybody dance!' : 'Dance with ' + host + '!',
      inviteExpired: 'Invitation expired.',
      inviteBusy: 'Your friend is busy. Try again soon!',
      inviteDeclined: 'Maybe next time!',
      holiday: 'Run through five gold stars with ' + companion() + '!',
      enter: 'Welcome home, ' + p.displayName + '!',
      playroom: 'Pick a toy or walk up to it!',
      train: 'All aboard! Move to hop off.',
      blocks: 'Let’s build a tower!',
      tumble: 'Crash! One more time?',
      tent: 'Our secret hideout ♥',
      tidy: 'All tidied up!',
      box: toys?.box === 0 ? 'Paper and paints!' : 'Stars and ribbons!',
      craft: projects[p.idea]?.title,
      made: 'Look what we made!',
      hang: 'Up on our wall!',
      think: 'Same idea! A ' + projects[p.idea]?.title.toLowerCase() + '!',
      book: stories[toys?.book]?.[2]?.replace('Butko', companion()),
      page: stories[toys?.book]?.[3]?.replace('Butko', companion()),
      back: 'Back in the house',
      hello: 'Hi, ' + p.displayName + '! ♥',
      catch: 'Pass the ball back to ' + companion() + '!',
      pass: p.passes % 5 === 0 ? p.passes + ' passes! ♥' : '',
      quiet: 'Move when you’re ready ♥',
      finish: 'See you soon! ♥',
      berry: 'Sweet strawberry!',
      pancakes: 'Mmm, pancakes!',
      cupcake: 'Sprinkles! ♥',
      sleep: clock.night ? 'Sweet dreams, ' + p.displayName + '!' : 'Time for a nap…',
      wake: 'Wide awake!',
      sit: 'So cosy!',
      taco: 'Crunch! Taco time!',
      brush: 'Brush, brush, brush! Sparkly smiles!',
      piano: 'A duet with ' + companion() + '!',
      read: stories[p.libraryPage]
        ?.slice(2)
        .map((line) => t(line.replace('Butko', companion())))
        .join(' '),
      wash: 'Squeaky clean!',
      flush: 'Whoosh! All fresh ♥',
    }[event.action]
    if (event.care) {
      const line =
        event.care === tasks.length
          ? 'Mrs. Key · Thank you for looking after Butmin and Butsley!'
          : 'Twins · ' + event.care + '/3 ♥ Next up · ' + tasks[event.care]
      if (event.care === tasks.length)
        speakLine({ speaker: 'Mrs. Key', text: 'Thank you for looking after Butmin and Butsley!' })
      tip(line, 4800)
    } else if (event.action === 'volunteer' || event.action === 'camp') tip(message, 4400)
    else if (message)
      tip(
        message,
        ['read', 'book', 'page', 'think'].includes(event.action) ? 6000 : 1950,
        event.action === 'read',
      )
    if (['shelve', 'leaveTent'].includes(event.action)) tip('', 0)
    if (event.action === 'hat') {
      saveHat(p.hat)
      tip(p.hat ? p.hatStyle + '!' : 'Hat off!', 1400)
    }
    if (event.action === 'fart') tip('Toot toot! ♥', 1400)
    if (event.action === 'poop') tip('Plop! A tiny friend!', 1600)
  }
  $('#bar').style.width = p.stink + '%'
  $('#bar').style.background = stinky ? '#a1cf36' : '#55dace'
  $('#stinkTitle').textContent = t(stinky ? 'Stinky!' : 'Stink')
  $('#pals').textContent =
    '♥ ' + (1 + frame.villagers.filter((v) => !v.scared).length) + ' / ' + (1 + frame.villagers.length)
  $('#mode').textContent = t(
    s.local
      ? 'Local Practise'
      : (s.code ? 'Private Server' : 'Quick Play') + ' · ' + frame.players.length + ' online',
  )
  for (const button of actions) {
    const action = button.dataset.action
    button.classList.toggle('cooling', p.until[action] > frame.time)
    if (action === 'hat') {
      button.setAttribute('aria-pressed', String(p.hat))
      if (button.dataset.icon !== hatIcon(p.hatStyle)) {
        button.dataset.icon = hatIcon(p.hatStyle)
        button.querySelector('svg').outerHTML = icon(button.dataset.icon)
      }
    }
  }
  if (state || p.trip) $('#trailMap').hidden = true
  else drawMap(p, frame.players, yaw)
  if (day.canSkip && s.breakfastPrompt !== day.day && !dialog.open && !state) timetable()
  view.render(frame, s.id, yaw, pitch, dt, now / 1000, clock.darkness)
}

const visit = takeVisit()
if (visit) start(visit.code ? 'join/' + visit.code : 'quick', { visit })
