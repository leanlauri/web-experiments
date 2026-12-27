import { bands, toyName } from './family.js'
import { classmates } from './classGames.js'
export const subjects = ['Main Character', 'Butko', ...classmates, 'Mrs. Key']
export const paints = ['#f74464', '#ffbc21', '#47bf84', '#24aaf3', '#9956d7', '#48223f']
export const width = 76,
  height = 26

// A small set of crayon shapes, drawn at any scale on the pupil's paper or the class wall.
export function portrait(ctx, character, x, y, size, tilt = 0, style = 0) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(tilt)
  ctx.scale(size / 100, size / 100)
  ctx.lineWidth = 2.7
  ctx.lineJoin = ctx.lineCap = 'round'
  const ink = '#48223f',
    cream = '#fff0c8',
    pink = '#ff90b3',
    gold = '#ffc23a',
    white = '#fffff4'
  ctx.strokeStyle = ink
  function dot(c, x, y, w, h = w, line = true) {
    ctx.fillStyle = c
    ctx.beginPath()
    ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
    ctx.fill()
    if (line) ctx.stroke()
  }
  function path(d, c, stroke = ink) {
    const p = new Path2D(d)
    if (c) {
      ctx.fillStyle = c
      ctx.fill(p)
    }
    ctx.strokeStyle = stroke
    ctx.stroke(p)
    ctx.strokeStyle = ink
  }
  const both = (fn) => {
    for (const s of [-1, 1]) {
      ctx.save()
      ctx.scale(s, 1)
      fn()
      ctx.restore()
    }
  }
  let ey = 0,
    ex = 13
  const rainbow = bands[character]
  if (rainbow) {
    rainbow.toReversed().forEach((value, i) => {
      const w = 46 - i * (rainbow.length === 4 ? 8 : 11)
      path(
        `M-${w} 24 V13 C-${w} ${12 - w * 1.52} ${w} ${12 - w * 1.52} ${w} 13 V24 Q${w} 45 ${w - 10} 39 H-${w - 10} Q-${w} 43 -${w} 24Z`,
        '#' + value.toString(16).padStart(6, '0'),
      )
    })
    path('M-7 39 Q0 25 7 39', white)
    ey = 9
    ex = 10
  } else if (character === 'Mrs. Key') {
    path('M-22 -15 V-26 C-22 -53 22 -53 22 -26 V-15 H11 V-26 C11 -39 -11 -39 -11 -26 V-15Z', cream)
    path('M-36 -18 H36 Q42 -18 42 -10 V30 Q42 37 36 37 H-36 Q-42 37 -42 30 V-10 Q-42 -18 -36 -18Z', gold)
    both(() => dot(cream, 18, 2, 10))
    dot(ink, 0, 8, 4)
    path('M0 10 l-4 9 h8Z', ink)
    path('M-36 -28 L-13 -17 V-28 L-36 -17Z', pink)
    ex = 18
    ey = 2
  } else if (character === 'Bao Bun') {
    dot(cream, 0, 7, 46, 32)
    dot(gold, 0, -28, 13, 13)
    dot('#efa442', 0, -23, 23, 4)
    dot(pink, 14, -34, 5)
    ey = 5
    ex = 18
  } else if (character === 'Bear' || character === 'Ferrandina') {
    const fur = character === 'Bear' ? '#928091' : '#d78344'
    both(() => {
      dot(fur, 28, -24, 14)
      dot(pink, 28, -24, 8, 8, false)
    })
    dot(fur, 0, 5, 39, 35)
    dot(cream, 0, 16, 16, 13)
    dot(ink, 0, 10, 6, 4)
    if (character === 'Ferrandina') {
      dot(pink, 0, -30, 18, 9)
      dot('#65b852', 0, 36, 33, 5)
    } else
      both(() => {
        dot(fur, 39, 16, 8, 13)
        dot(cream, 39, 16, 4, 6, false)
      })
    ex = 16
    ey = 0
  } else if (character === 'William') {
    both(() => {
      dot('#d5faff', 27, 7, 17, 20)
      path('M10 -20 L19 -38')
      dot(gold, 19, -38, 4)
    })
    dot(gold, 0, 6, 26, 34)
    for (const dy of [17, 27]) dot(ink, 0, dy, dy === 17 ? 24 : 20, 3)
    ey = -6
    ex = 10
  } else if (character === 'Zip') {
    dot('#ff9138', 0, 0, 27, 42)
    for (let i = 0; i < 5; i++) dot(ink, i % 2 ? 3 : -3, 10 + i * 6, 5, 2)
    dot(gold, 3, 7, 4, 6)
    ey = -14
    ex = 11
  } else {
    dot('#68ace6', 0, 0, 40, 41)
    dot(cream, 0, 18, 30, 22)
    ey = -11
    ex = 16
  }
  both(() => {
    dot(ink, ex, ey, 3.8, 5, false)
    dot(white, ex - 1, ey - 2, 1.3, 1.3, false)
    dot(pink, ex + 7, ey + 7, 4, 2.6, false)
  })
  if (character === 'Angry Rainbow') {
    both(() => path('M4 4 L17 -3'))
    path('M-8 17 H8 Q0 34 -8 17Z', ink)
    dot(white, 0, 19, 3, 2, false)
  } else {
    const my =
      character === 'Mrs. Key' ? 23 : character === 'Bear' || character === 'Ferrandina' ? 17 : ey + 6
    path(`M-5 ${my} q5 7 10 0`)
  }
  // Wax-pencil strokes and tiny heart stickers.
  ctx.globalAlpha = 0.16
  ctx.lineWidth = 1.5
  for (let i = 0; i < 19; i++)
    path(`M${-22 + i * 2.35} 19 l${6 + style} -${20 + Math.sin(i) * 6}`, null, white)
  ctx.globalAlpha = 1
  if (style) {
    ctx.translate(style % 2 ? 38 : -36, -31)
    path('M0 6 C-17 -5 -5 -13 0 -7 C6 -14 15 -4 0 6Z', paints[style % 5])
  }
  ctx.restore()
}

// Private-server postcards use only a fixed-size grid of colour numbers.
// A transparent square is 0. No image files, URLs or player text are accepted.
export function postcard(paper) {
  const small = document.createElement('canvas')
  small.width = width
  small.height = height
  const ctx = small.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(paper, 0, 0, width, height)
  const { data } = ctx.getImageData(0, 0, width, height)
  const palette = [...paints, '#fff5dc'].map((c) =>
    c
      .slice(1)
      .match(/../g)
      .map((hex) => parseInt(hex, 16)),
  )
  let result = ''
  for (let i = 0; i < data.length; i += 4) {
    let best = Infinity,
      colour = 0
    if (data[i + 3] > 43)
      palette.forEach(([r, g, b], j) => {
        const d = (data[i] - r) ** 2 + (data[i + 1] - g) ** 2 + (data[i + 2] - b) ** 2
        if (d < best) {
          best = d
          colour = j + 1
        }
      })
    result += colour
  }
  return result
}
export function displayCard(ctx, card) {
  const colours = [null, ...paints, '#fff5dc']
  const unit = ctx.canvas.width / width
  for (let i = 0; i < card.length; i++)
    if (card[i] !== '0') {
      ctx.fillStyle = colours[card[i]]
      ctx.fillRect(
        (i % width) * unit,
        ((i / width) | 0) * unit + (ctx.canvas.height - height * unit) / 2,
        unit + 0.35,
        unit + 0.35,
      )
    }
}
export function classWall(canvas, card, index) {
  const ctx = canvas.getContext('2d')
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  if (card.pixels) displayCard(ctx, card.pixels)
  else
    portrait(
      ctx,
      subjects[card.subject],
      canvas.width / 2,
      canvas.height / 2,
      canvas.height * 0.96,
      Math.sin(index * 4) * 0.137,
      index + 1,
    )
  canvas.setAttribute(
    'aria-label',
    toyName(card.artist) + ' painted ' + (card.pixels ? 'a picture' : toyName(subjects[card.subject])),
  )
}
