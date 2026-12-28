import { t } from './language.js'
import { trails, loopRadius, worldRadius, villageRadius, outside } from './trails.js'

const map = document.querySelector('#trailMap')
const place = document.querySelector('#place')
const ctx = map.querySelector('canvas').getContext('2d')
const scale = 116 / worldRadius
ctx.translate(128, 128)
ctx.scale(scale, scale)
ctx.lineJoin = ctx.lineCap = 'round'

function circle(x, z, r, color, outline, width = 1) {
  ctx.beginPath()
  ctx.arc(x, z, r, 0, Math.PI * 2)
  ctx.fillStyle = color
  ctx.fill()
  if (outline) {
    ctx.strokeStyle = outline
    ctx.lineWidth = width
    ctx.stroke()
  }
}

export function drawMap(player, players, yaw) {
  map.hidden = !outside(player)
  if (map.hidden) return
  const destination = trails.find((t) => Math.hypot(t.x - player.x, t.z - player.z) < 6)
  place.textContent = t(destination?.name || 'Forest trail')
  const ink = '#492e47',
    sand = '#ffe49d'
  ctx.clearRect(-48, -48, 96, 96)
  circle(0, 0, worldRadius + 2, '#fff6d8', ink, 2)
  circle(0, 0, worldRadius, '#5aac78')
  circle(0, 0, loopRadius, '#77c985', sand, 2.4)
  for (const { x, z, color } of trails) {
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(x, z)
    ctx.strokeStyle = sand
    ctx.lineWidth = 2.4
    ctx.stroke()
    circle(x, z, 4.2, color, ink, 1.3)
  }
  circle(0, 0, villageRadius, '#c4e582', sand, 1.2)
  ctx.fillStyle = '#fffbdd'
  ctx.fillRect(-5, -2, 10, 8)
  ctx.fillStyle = '#fa6968'
  ctx.beginPath()
  ctx.moveTo(-8, -1)
  ctx.lineTo(0, -8)
  ctx.lineTo(8, -1)
  ctx.fill()
  for (const p of players) if (!p.inside && p.id !== player.id) circle(p.x, p.z, 2.55, '#fff', ink, 1.1)
  ctx.save()
  ctx.translate(player.x, player.z)
  ctx.rotate(-yaw)
  ctx.beginPath()
  ctx.moveTo(0, -6.5)
  ctx.lineTo(4.5, 4.4)
  ctx.lineTo(0, 2.8)
  ctx.lineTo(-4.5, 4.4)
  ctx.closePath()
  ctx.strokeStyle = '#fff'
  ctx.lineWidth = 3.5
  ctx.stroke()
  ctx.strokeStyle = ink
  ctx.lineWidth = 1.4
  ctx.stroke()
  ctx.fillStyle = '#ff579e'
  ctx.fill()
  ctx.restore()
}
