import { t } from './language.js'
import { paints, subjects, portrait, postcard, classWall } from './portraits.js'
import { twinOf, toyName } from './family.js'
import { icon } from './icons.js'
import { play } from './sound.js'
import { saveGrade, schoolKey, tunes } from './schoolwork.js'

const $ = (selector) => document.querySelector(selector)
export const paintingKey = 'buttie-class-art'
const names = ['Cherry', 'Sunshine', 'Mint', 'Sky', 'Grape', 'Plum']

export function artDesk(sheet, report, work, group, absent) {
  sheet(
    'Art studio',
    `
  <div id="artDesk">
    <div id="artWall" aria-label="Class portraits">
      <button class="cream" id="prevArt" aria-label="Previous artists">‹</button>
      <div id="artCards"></div>
      <button class="cream" id="nextArt" aria-label="Next artists">›</button>
    </div>
    <p id="portraitHint">Tap an artist to paint their portrait.${group.local ? '' : group.privateRoom ? ' Share your drawing with this private class.' : ' Portrait stamps appear on the class wall.'}</p>
    <canvas id="paper" width="760" height="266" aria-label="Draw on this paper with a finger or mouse"></canvas>
    <div id="paints">${paints.map((color, i) => `<button style="--paint:${color}" aria-label="${names[i]}" aria-pressed="${i === 0}" data-ink="${i}"></button>`).join('')}</div>
    <div class="classLinks">
    <button class="pink" id="stampArt">Stamp</button>
    <button class="cream" id="undoArt">Undo</button>
    <button class="cream" id="clearArt">Clear</button>
    <button class="gold" id="saveArt">Save picture</button>
    ${group.privateRoom ? '<button class="blue" id="shareArt">Share with class</button>' : ''}
    <button class="cream" id="report">Subjects</button>
    </div>
    <p id="artHint" role="status">Use 3 colours and save your picture for an A+!</p>
  </div>`,
  )
  const canvas = $('#paper')
  const ctx = canvas.getContext('2d')
  ctx.lineWidth = 12
  ctx.lineCap = ctx.lineJoin = 'round'
  let ink = 0,
    stroke,
    changed = false,
    stamps = 0
  const history = []
  const saved = localStorage.getItem(paintingKey)
  if (saved?.startsWith('data:image/png;base64,')) {
    const image = new Image()
    image.onload = () => {
      if (!changed) ctx.drawImage(image, 0, 0)
    }
    image.src = saved
  }
  function edit() {
    changed = true
    if (history.length === 12) history.shift()
    history.push(ctx.getImageData(0, 0, 760, 266))
  }
  function done() {
    work('art')
    $('#artHint').textContent = t('Save a picture with 3 colours for an A+!')
  }
  for (const button of document.querySelectorAll('[data-ink]')) {
    button.onclick = () => {
      $('[data-ink][aria-pressed=true]').setAttribute('aria-pressed', 'false')
      ink = Number(button.dataset.ink)
      button.setAttribute('aria-pressed', 'true')
    }
  }
  const artists = [
    twinOf(group.character),
    ...subjects.filter((s) => s !== twinOf(group.character) && s !== group.character),
  ]
  const plushCards = artists.map((artist, i) => {
    const start = subjects.indexOf(artist)
    return { artist, subject: (start + 1 + ((group.day + i * 3) % (subjects.length - 1))) % subjects.length }
  })
  let offset = 0,
    peers = [],
    away,
    cards
  function refreshArtists(first) {
    away = absent()
    cards = [...peers, ...plushCards.filter((card) => card.artist !== away)]
    offset = Math.max(0, cards.indexOf(first))
    renderWall()
  }
  function renderWall() {
    const row = $('#artCards')
    row.replaceChildren()
    const count = innerWidth < 530 ? 3 : 4
    for (let i = 0; i < count; i++) {
      const index = (offset + i) % cards.length
      const card = cards[index]
      const b = document.createElement('button')
      b.className = 'pictureCard'
      b.dataset.artist = card.artist
      const paper = document.createElement('canvas')
      paper.width = 304
      paper.height = 144
      classWall(paper, card, index)
      b.append(paper, (card.id ? '★ ' : '') + toyName(card.artist))
      b.title = t(paper.getAttribute('aria-label'))
      paper.setAttribute('aria-label', b.title)
      b.onclick = () => {
        edit()
        const n = stamps++ % 5
        portrait(
          ctx,
          card.artist,
          [380, 177, 583, 85, 675][n],
          134,
          n < 3 ? 220 : 143,
          Math.sin(n * 4) * 0.12,
        )
        done()
        if (!group.local && !group.privateRoom)
          group.send('artBoard', { kind: 'portrait', choice: subjects.indexOf(card.artist) })
      }
      row.append(b)
    }
  }
  refreshArtists()
  for (const [id, direction] of [
    ['#prevArt', -1],
    ['#nextArt', 1],
  ]) {
    $(id).onclick = () => {
      offset = (offset + direction * (innerWidth < 530 ? 3 : 4) + cards.length) % cards.length
      renderWall()
    }
  }
  if (!group.local)
    group.watch((other) => {
      // An empty reply to opening the desk can arrive after a page turn.
      if (!other.length && !peers.length) return
      peers = other
      // Show newly shared work at the front of the wall.
      refreshArtists()
    })
  if (group.privateRoom)
    $('#shareArt').onclick = () => {
      const pixels = postcard(canvas)
      if (!/[1-7]/.test(pixels)) {
        $('#artHint').textContent = t('Paint something first!')
        return
      }
      group.send('artBoard', { kind: 'picture', pixels })
      $('#artHint').textContent = t('Sharing with this class until you leave Art.')
    }
  function draw(event, dot = false) {
    if (stroke !== event.pointerId) return
    const box = canvas.getBoundingClientRect()
    const x = ((event.clientX - box.left) * canvas.width) / box.width
    const y = ((event.clientY - box.top) * canvas.height) / box.height
    if (dot) {
      ctx.beginPath()
      ctx.arc(x, y, ctx.lineWidth / 2, 0, Math.PI * 2)
      ctx.fillStyle = paints[ink]
      ctx.fill()
    } else {
      ctx.lineTo(x, y)
      ctx.stroke()
    }
    ctx.beginPath()
    ctx.moveTo(x, y)
  }
  canvas.onpointerdown = (event) => {
    if (stroke !== undefined) return
    edit()
    stroke = event.pointerId
    canvas.setPointerCapture(stroke)
    ctx.strokeStyle = paints[ink]
    draw(event, true)
    done()
  }
  canvas.onpointermove = draw
  canvas.onlostpointercapture = () => {
    stroke = undefined
  }
  $('#stampArt').onclick = () => {
    edit()
    const i = stamps++
    ctx.save()
    ctx.translate([380, 218, 542, 90, 670][i % 5], [128, 165, 94, 90, 161][i % 5])
    ctx.rotate(Math.sin(i * 9 + 2) * 0.24)
    ctx.fillStyle = paints[ink]
    ctx.beginPath()
    for (let n = 0; n < 10; n++) {
      const a = (n * Math.PI) / 5
      const r = n % 2 ? 40 : 76
      ctx.lineTo(Math.sin(a) * r, -Math.cos(a) * r)
    }
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle = paints[ink]
    ctx.lineWidth = 9
    ctx.stroke()
    // The smile is a separate colour so it doesn't count as a second paint.
    ctx.fillStyle = ctx.strokeStyle = ink === 5 ? 'white' : '#391730'
    for (const x of [-14, 14]) {
      ctx.beginPath()
      ctx.ellipse(x, -4, 4, 6, 0, 0, 2 * Math.PI)
      ctx.fill()
    }
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.arc(0, 3, 9, 0.4, Math.PI - 0.4)
    ctx.stroke()
    ctx.restore()
    done()
  }
  $('#undoArt').onclick = () => {
    if (history.length) ctx.putImageData(history.pop(), 0, 0)
  }
  $('#clearArt').onclick = () => {
    edit()
    ctx.clearRect(0, 0, 760, 266)
  }
  $('#saveArt').onclick = () => {
    // Count the paints still visible after undoing, clearing or reopening a picture.
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data
    const palette = new Set(paints.map((hex) => parseInt(hex.slice(1), 16)))
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i + 3] === 255) palette.delete((pixels[i] << 16) | (pixels[i + 1] << 8) | pixels[i + 2])
    }
    const used = paints.length - palette.size
    if (!used && !pixels.some((v, i) => i % 4 === 3 && v > 0)) {
      $('#artHint').textContent = t('Add a little colour first!')
      return
    }
    localStorage.setItem(paintingKey, canvas.toDataURL())
    if (used >= 3) saveGrade('art')
    play(used >= 3 ? 'awaken' : 'made')
    $('#artHint').textContent = t(
      used >= 3
        ? 'Picture saved! Art A+ · See it by the classroom window!'
        : 'Picture saved! ' + used + ' / 3 colours for an A+',
    )
  }
  $('#report').onclick = report
  return () => {
    // Keep the first visible artist in place when a classmate returns.
    if (away !== absent()) refreshArtists(cards[offset])
  }
}

const bells = ['apple', 'star', 'trees', 'butterfly']
export function musicDesk(sheet, report, work) {
  const key = schoolKey + '-tunes'
  const saved = Number(localStorage.getItem(key))
  let round = Number.isInteger(saved) && saved > 0 && saved < tunes.length ? saved : 0,
    step = 0
  function newTune() {
    const tune = tunes[round]
    sheet(
      'Music · Tune ' + (round + 1) + ' of ' + tunes.length,
      `
      <div id="melody">${tune.map((n) => '<span>' + icon(bells[n]) + '</span>').join('')}</div>
      <div id="bells">${bells.map((name, i) => `<button class="${['pink', 'gold', 'green', 'blue'][i]}" data-note="${i}" data-icon="${name}">${['Do', 'Re', 'Mi', 'Sol'][i]}</button>`).join('')}</div>
      <div class="classLinks">
      <button class="cream" id="report">Subjects</button>
      <p id="hint" role="status">Play the pictures in order!</p>
      <button class="cream" id="listen">Listen</button></div>`,
    )
    const notes = [...document.querySelectorAll('#melody span')]
    const listen = () =>
      tune.forEach((note, i) =>
        setTimeout(() => {
          if (!notes[i].isConnected) return
          play('note' + note)
          notes[i].animate([{ transform: 'scale(1.34)' }, { transform: 'scale(1)' }], 300)
        }, i * 390),
      )
    $('#listen').onclick = listen
    $('#report').onclick = report
    for (const button of document.querySelectorAll('[data-note]')) {
      button.onclick = () => {
        if (step === tune.length) return
        const n = Number(button.dataset.note)
        play('note' + n)
        if (n !== tune[step]) {
          $('#hint').textContent = t('Try the next picture!')
          return
        }
        work('music')
        notes[step++].classList.add('sung')
        $('#hint').textContent = t('Keep going!')
        if (step === tune.length) {
          const final = round + 1 === tunes.length
          if (final) {
            saveGrade('music')
            play('awaken')
          }
          localStorage.setItem(key, String((round + 1) % tunes.length))
          $('#hint').textContent = t(final ? 'Perfect tune! Music A+!' : 'Perfect tune!')
          $('#listen').textContent = t(final ? 'Play again' : 'Next tune')
          $('#listen').onclick = () => {
            round = (round + 1) % tunes.length
            step = 0
            newTune()
          }
        }
      }
    }
  }
  newTune()
}
