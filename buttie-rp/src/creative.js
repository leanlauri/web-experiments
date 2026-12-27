import { icon } from './icons.js'
import { play } from './sound.js'
import { saveGrade, schoolKey, tunes } from './schoolwork.js'

const $ = (selector) => document.querySelector(selector)
export const paintingKey = 'buttie-class-art'
const paints = ['#f74464', '#ffbc21', '#47bf84', '#24aaf3', '#9956d7', '#48223f']
const names = ['Cherry', 'Sunshine', 'Mint', 'Sky', 'Grape', 'Plum']

export function artDesk(sheet, report, work) {
  sheet(
    'Art studio',
    `
  <div id="artDesk">
    <canvas id="paper" width="760" height="266" aria-label="Draw on this paper with a finger or mouse"></canvas>
    <div id="paints">${paints.map((color, i) => `<button style="--paint:${color}" aria-label="${names[i]}" aria-pressed="${i === 0}" data-ink="${i}"></button>`).join('')}</div>
    <div class="classLinks">
    <button class="pink" id="stampArt">Stamp</button>
    <button class="cream" id="undoArt">Undo</button>
    <button class="cream" id="clearArt">Clear</button>
    <button class="gold" id="saveArt">Save picture</button>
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
    $('#artHint').textContent = 'Save a picture with 3 colours for an A+!'
  }
  for (const button of document.querySelectorAll('[data-ink]')) {
    button.onclick = () => {
      $('[data-ink][aria-pressed=true]').setAttribute('aria-pressed', 'false')
      ink = Number(button.dataset.ink)
      button.setAttribute('aria-pressed', 'true')
    }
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
    if (!used) {
      $('#artHint').textContent = 'Add a little colour first!'
      return
    }
    localStorage.setItem(paintingKey, canvas.toDataURL())
    if (used >= 3) saveGrade('art')
    play(used >= 3 ? 'awaken' : 'made')
    $('#artHint').textContent =
      used >= 3
        ? 'Picture saved! Art A+ · See it by the classroom window!'
        : 'Picture saved! ' + used + ' / 3 colours for an A+'
  }
  $('#report').onclick = report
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
          $('#hint').textContent = 'Try the next picture!'
          return
        }
        work('music')
        notes[step++].classList.add('sung')
        $('#hint').textContent = 'Keep going!'
        if (step === tune.length) {
          const final = round + 1 === tunes.length
          if (final) {
            saveGrade('music')
            play('awaken')
          }
          localStorage.setItem(key, String((round + 1) % tunes.length))
          $('#hint').textContent = final ? 'Perfect tune! Music A+!' : 'Perfect tune!'
          $('#listen').textContent = final ? 'Play again' : 'Next tune'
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
